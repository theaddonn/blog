/**
 * Comments, replies and votes on posts.
 *
 * Spam rules, in order: you need a GitHub or Discord account to comment or vote on a comment;
 * comments from accounts younger than 30 days wait for approval, and can't vote on comments, until
 * one of theirs has been approved; link-heavy comments wait too; reports from three established
 * accounts hide a comment until it's looked at; and there are per-account limits on top of the
 * per-IP limit in index.ts.
 */

import { avatarPath } from './avatars';
import { HttpError, clientIp, hmac, json, readJson } from './http';
import { publicUser, type User } from './auth';

/** Keep in step with src/components/react/discussion/Composer.tsx. */
const MAX_LENGTH = 4000;
const MAX_LINES = 80;
const MINUTE = 60 * 1000;
const LIMITS = [
  { count: 5, within: 10 * MINUTE, message: 'Slow down a little. Try again in a few minutes.' },
  { count: 40, within: 24 * 60 * MINUTE, message: "That's a lot of comments for one day. Try again tomorrow." },
];
const REPORTS_TO_HIDE = 3;
const MAX_LINKS = 3;

type Status = 'visible' | 'held' | 'deleted' | 'removed';

interface CommentRow {
  id: string;
  post: string;
  parent_id: string | null;
  user_id: string;
  body: string;
  status: Status;
  up: number;
  down: number;
  reports: number;
  created_at: number;
  edited_at: number | null;
  name: string;
  avatar: string | null;
  github_login: string | null;
  role: User['role'];
}

// ---------------------------------------------------------------------- posts

/** Posts known to exist. Only those: caching misses too would let random slugs fill memory. */
const knownPosts = new Set<string>();

/** A post exists if the site has a page for it. */
async function checkPost(env: Env, post: string) {
  if (!/^[a-z0-9-]{1,100}$/.test(post)) throw new HttpError(404, 'No such post.');
  if (env.SKIP_POST_CHECK || knownPosts.has(post)) return;
  const page = await env.ASSETS.fetch(new Request(`${env.SITE_ORIGIN}/writing/${post}/`));
  if (!page.ok) throw new HttpError(404, 'No such post.');
  knownPosts.add(post);
}

const anonVoter = async (env: Env, request: Request) => `a:${await hmac(env.IP_SALT, clientIp(request))}`;

async function postVotes(env: Env, post: string, voter: string, admin: boolean) {
  const counts = await env.DB.prepare(
    'SELECT COALESCE(SUM(value = 1), 0) AS up, COALESCE(SUM(value = -1), 0) AS down FROM post_votes WHERE post = ?',
  )
    .bind(post)
    .first<{ up: number; down: number }>();
  const mine = await env.DB.prepare('SELECT value FROM post_votes WHERE post = ? AND voter = ?').bind(post, voter).first<{ value: number }>();
  const up = counts?.up ?? 0;
  const down = counts?.down ?? 0;
  // A score, like a comment's. The split into ups and downs is only for the author.
  return { score: up - down, mine: mine?.value ?? 0, ...(admin ? { up, down } : {}) };
}

/** Every post's score, comment count and views, for the writing index. The same for everyone, so no voter needed. */
export async function postStats(env: Env) {
  const [scores, counts, views] = await env.DB.batch<{ post: string; n: number }>([
    env.DB.prepare('SELECT post, SUM(value) AS n FROM post_votes GROUP BY post'),
    env.DB.prepare("SELECT post, COUNT(*) AS n FROM comments WHERE status = 'visible' GROUP BY post"),
    env.DB.prepare('SELECT post, views AS n FROM post_views'),
  ]);
  const posts: Record<string, { score: number; comments: number; views: number }> = {};
  const entry = (post: string) => (posts[post] ??= { score: 0, comments: 0, views: 0 });
  for (const row of scores.results) entry(row.post).score = row.n;
  for (const row of counts.results) entry(row.post).comments = row.n;
  for (const row of views.results) entry(row.post).views = row.n;
  return json({ posts });
}

/** How long until the same reader opening the same post is a new view. */
const VIEW_AGAIN_AFTER = 12 * 60 * MINUTE;

const postViews = async (env: Env, post: string) =>
  (await env.DB.prepare('SELECT views FROM post_views WHERE post = ?').bind(post).first<number>('views')) ?? 0;

/**
 * Counts one opening of a post. The same reader (an IP and a browser, so the people behind one
 * address aren't one reader) counts again after 12 hours; a reload before that doesn't. Crawlers and
 * the apps that fetch a link to show a preview of it count like anyone else.
 */
export async function countView(request: Request, env: Env, post: string) {
  const now = Date.now();
  const reader = await hmac(env.IP_SALT, `${post}:${clientIp(request)}:${request.headers.get('user-agent') ?? ''}`);
  const mark = await env.DB.prepare(
    `INSERT INTO post_view_marks (reader, seen_at) VALUES (?1, ?2)
     ON CONFLICT (reader) DO UPDATE SET seen_at = excluded.seen_at WHERE post_view_marks.seen_at <= ?3`,
  )
    .bind(reader, now, now - VIEW_AGAIN_AFTER)
    .run();
  if (!mark.meta.changes) return;
  await env.DB.batch([
    env.DB.prepare('INSERT INTO post_views (post, views) VALUES (?, 1) ON CONFLICT (post) DO UPDATE SET views = views + 1').bind(post),
    env.DB.prepare('DELETE FROM post_view_marks WHERE seen_at < ?').bind(now - VIEW_AGAIN_AFTER),
  ]);
}

/** A browser saying it has opened a post. Answers with the count, this view included. */
export async function viewPost(request: Request, env: Env, post: string) {
  await checkPost(env, post);
  await countView(request, env, post);
  return json({ views: await postViews(env, post) });
}

/** Everything a post's page shows: its thumbs and its comments, as the person asking may see them. */
export async function getPost(request: Request, env: Env, post: string, me: User | null) {
  await checkPost(env, post);
  const admin = me?.role === 'admin';
  const voter = me ? `u:${me.id}` : await anonVoter(env, request);

  const { results: rows } = await env.DB.prepare(
    `SELECT c.*, u.name, u.avatar, u.github_login, u.role FROM comments c JOIN users u ON u.id = c.user_id
     WHERE c.post = ? ORDER BY c.created_at`,
  )
    .bind(post)
    .all<CommentRow>();
  // Held comments are only shown to their author and to the site's author; to everyone else they're gone.
  for (const row of rows) if (row.status === 'held' && !admin && row.user_id !== me?.id) row.status = 'removed';

  const { results: myVotes } = me
    ? await env.DB.prepare('SELECT v.comment_id, v.value FROM comment_votes v JOIN comments c ON c.id = v.comment_id WHERE c.post = ? AND v.user_id = ?')
        .bind(post, me.id)
        .all<{ comment_id: string; value: number }>()
    : { results: [] };
  const voteOf = new Map(myVotes.map((vote) => [vote.comment_id, vote.value]));

  // A deleted comment stays as a placeholder while replies under it are still there.
  const childrenOf = new Map<string, CommentRow[]>();
  for (const row of rows) if (row.parent_id) childrenOf.set(row.parent_id, [...(childrenOf.get(row.parent_id) ?? []), row]);
  const keep = (row: CommentRow): boolean => (row.status !== 'deleted' && row.status !== 'removed') || (childrenOf.get(row.id) ?? []).some(keep);

  return json({
    me: me && publicUser(me),
    votes: await postVotes(env, post, voter, admin),
    views: await postViews(env, post),
    comments: rows.filter(keep).map((row) => present(row, me, voteOf.get(row.id) ?? 0)),
  });
}

function present(row: CommentRow, me: User | null, mine: number) {
  const gone = row.status === 'deleted' || row.status === 'removed';
  return {
    id: row.id,
    parent: row.parent_id,
    status: row.status,
    body: gone ? '' : row.body,
    author: gone
      ? null
      : { id: row.user_id, name: row.name, avatar: avatarPath(row.user_id, row.avatar), github: row.github_login, owner: row.role === 'admin' },
    score: row.up - row.down,
    mine,
    own: row.user_id === me?.id,
    reports: me?.role === 'admin' ? row.reports : undefined,
    createdAt: row.created_at,
    editedAt: row.edited_at,
  };
}

export async function votePost(request: Request, env: Env, post: string, me: User | null) {
  await checkPost(env, post);
  const { value } = await readJson<{ value: number }>(request);
  if (![-1, 0, 1].includes(value)) throw new HttpError(400, 'A vote is -1, 0 or 1.');
  if (me?.role === 'banned') throw new HttpError(403, "You can't vote.");
  const voter = me ? `u:${me.id}` : await anonVoter(env, request);
  await (value
    ? env.DB.prepare(
        'INSERT INTO post_votes (post, voter, value, created_at) VALUES (?, ?, ?, ?) ON CONFLICT (post, voter) DO UPDATE SET value = excluded.value',
      ).bind(post, voter, value, Date.now())
    : env.DB.prepare('DELETE FROM post_votes WHERE post = ? AND voter = ?').bind(post, voter)
  ).run();
  return json(await postVotes(env, post, voter, me?.role === 'admin'));
}

// ------------------------------------------------------------------- comments

function signedIn(me: User | null): User {
  if (!me) throw new HttpError(401, 'Sign in first.');
  if (me.role === 'banned') throw new HttpError(403, "You've been banned from commenting.");
  return me;
}

function cleanBody(raw: unknown) {
  const body = typeof raw === 'string' ? raw.replace(/\r\n?/g, '\n').replace(/\n{4,}/g, '\n\n\n').trim() : '';
  if (!body) throw new HttpError(400, 'Write something first.');
  if (body.length > MAX_LENGTH) throw new HttpError(400, `Keep it under ${MAX_LENGTH} characters.`);
  if (body.split('\n').length > MAX_LINES) throw new HttpError(400, `That's a lot of lines. Keep it under ${MAX_LINES}.`);
  return body;
}

const linkCount = (body: string) => body.match(/https?:\/\//g)?.length ?? 0;

async function getComment(env: Env, id: string) {
  const row = await env.DB.prepare('SELECT c.*, u.name, u.avatar, u.github_login, u.role FROM comments c JOIN users u ON u.id = c.user_id WHERE c.id = ?')
    .bind(id)
    .first<CommentRow>();
  if (!row) throw new HttpError(404, 'That comment is gone.');
  return row;
}

export async function addComment(request: Request, env: Env, post: string, rawMe: User | null) {
  const me = signedIn(rawMe);
  await checkPost(env, post);
  const { body: rawBody, parent } = await readJson<{ body?: string; parent?: string | null }>(request);
  const body = cleanBody(rawBody);

  if (parent) {
    const parentRow = await getComment(env, parent);
    if (parentRow.post !== post || parentRow.status === 'held') throw new HttpError(400, "You can't reply to that.");
  }

  if (me.role !== 'admin') {
    for (const limit of LIMITS) {
      const recent = await env.DB.prepare('SELECT COUNT(*) AS n FROM comments WHERE user_id = ? AND created_at > ?')
        .bind(me.id, Date.now() - limit.within)
        .first<number>('n');
      if ((recent ?? 0) >= limit.count) throw new HttpError(429, limit.message);
    }
    const duplicate = await env.DB.prepare('SELECT 1 FROM comments WHERE user_id = ? AND body = ? AND created_at > ?')
      .bind(me.id, body, Date.now() - 60 * MINUTE)
      .first();
    if (duplicate) throw new HttpError(409, 'You just said that.');
  }

  const held = me.role === 'user' || (me.role === 'trusted' && linkCount(body) > MAX_LINKS);
  const id = crypto.randomUUID();
  // Like Reddit, a comment starts with its author's upvote, which they can take back.
  await env.DB.batch([
    env.DB.prepare('INSERT INTO comments (id, post, parent_id, user_id, body, status, up, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)').bind(
      id,
      post,
      parent ?? null,
      me.id,
      body,
      held ? 'held' : 'visible',
      Date.now(),
    ),
    env.DB.prepare('INSERT INTO comment_votes (comment_id, user_id, value) VALUES (?, ?, 1)').bind(id, me.id),
  ]);
  return json(present(await getComment(env, id), me, 1), { status: 201 });
}

export async function editComment(request: Request, env: Env, id: string, rawMe: User | null) {
  const me = signedIn(rawMe);
  const row = await getComment(env, id);
  if (row.user_id !== me.id || (row.status !== 'visible' && row.status !== 'held')) throw new HttpError(403, "You can't edit that.");
  const body = cleanBody((await readJson<{ body?: string }>(request)).body);
  // An edit that adds a pile of links goes back for approval.
  const status = row.status === 'visible' && me.role !== 'admin' && linkCount(body) > MAX_LINKS ? 'held' : row.status;
  await env.DB.prepare('UPDATE comments SET body = ?, status = ?, edited_at = ? WHERE id = ?').bind(body, status, Date.now(), id).run();
  return json(present(await getComment(env, id), me, await myVote(env, id, me.id)));
}

async function myVote(env: Env, id: string, userId: string) {
  return (await env.DB.prepare('SELECT value FROM comment_votes WHERE comment_id = ? AND user_id = ?').bind(id, userId).first<number>('value')) ?? 0;
}

/** Your own comment becomes "deleted"; the author of the site removing one makes it "removed". */
export async function deleteComment(env: Env, id: string, rawMe: User | null) {
  const me = signedIn(rawMe);
  const row = await getComment(env, id);
  const own = row.user_id === me.id;
  if (!own && me.role !== 'admin') throw new HttpError(403, "That's not yours.");
  await env.DB.prepare("UPDATE comments SET status = ?, body = '' WHERE id = ?").bind(own ? 'deleted' : 'removed', id).run();
  return json({ ok: true });
}

export async function voteComment(request: Request, env: Env, id: string, rawMe: User | null) {
  const me = signedIn(rawMe);
  const { value } = await readJson<{ value: number }>(request);
  if (![-1, 0, 1].includes(value)) throw new HttpError(400, 'A vote is -1, 0 or 1.');
  const row = await getComment(env, id);
  if (row.user_id === me.id) {
    // Your own comment, as on Reddit: it starts upvoted, and you can change that, even while it waits for approval.
    if (row.status !== 'visible' && row.status !== 'held') throw new HttpError(400, "You can't vote on that.");
  } else {
    // New accounts vote on others once one of their comments has been approved, so fake accounts can't pile on.
    if (me.role === 'user') throw new HttpError(403, 'You can vote on comments once one of yours has been approved.');
    if (row.status !== 'visible') throw new HttpError(400, "You can't vote on that.");
  }
  await env.DB.batch([
    value
      ? env.DB.prepare(
          'INSERT INTO comment_votes (comment_id, user_id, value) VALUES (?, ?, ?) ON CONFLICT (comment_id, user_id) DO UPDATE SET value = excluded.value',
        ).bind(id, me.id, value)
      : env.DB.prepare('DELETE FROM comment_votes WHERE comment_id = ? AND user_id = ?').bind(id, me.id),
    env.DB.prepare(
      `UPDATE comments SET up = (SELECT COUNT(*) FROM comment_votes WHERE comment_id = ?1 AND value = 1),
       down = (SELECT COUNT(*) FROM comment_votes WHERE comment_id = ?1 AND value = -1) WHERE id = ?1`,
    ).bind(id),
  ]);
  const updated = await getComment(env, id);
  return json({ score: updated.up - updated.down, mine: value });
}

export async function reportComment(env: Env, id: string, rawMe: User | null) {
  const me = signedIn(rawMe);
  const row = await getComment(env, id);
  if (row.user_id === me.id) throw new HttpError(400, "That's your own comment.");
  await env.DB.batch([
    env.DB.prepare('INSERT OR IGNORE INTO comment_reports (comment_id, user_id) VALUES (?, ?)').bind(id, me.id),
    // Only reports from established accounts count towards hiding, so a few fresh accounts can't hide anyone.
    env.DB.prepare(
      `UPDATE comments SET reports = (SELECT COUNT(*) FROM comment_reports r JOIN users u ON u.id = r.user_id
       WHERE r.comment_id = ?1 AND u.role IN ('trusted', 'admin')) WHERE id = ?1`,
    ).bind(id),
    // Enough reports hide it until it's been looked at. Not the site author's own comments.
    env.DB.prepare(`UPDATE comments SET status = 'held' WHERE id = ? AND status = 'visible' AND reports >= ? AND ? != 'admin'`).bind(
      id,
      REPORTS_TO_HIDE,
      row.role,
    ),
  ]);
  return json({ ok: true });
}

// --------------------------------------------------------------- moderation

function admin(me: User | null) {
  if (me?.role !== 'admin') throw new HttpError(403, 'Only the author of the site can do that.');
}

/** Shows a held comment, clears its reports and lets its author comment freely from now on. */
export async function approveComment(env: Env, id: string, me: User | null) {
  admin(me);
  const row = await getComment(env, id);
  await env.DB.batch([
    env.DB.prepare("UPDATE comments SET status = 'visible', reports = 0 WHERE id = ? AND status = 'held'").bind(id),
    env.DB.prepare('DELETE FROM comment_reports WHERE comment_id = ?').bind(id),
    env.DB.prepare("UPDATE users SET role = 'trusted' WHERE id = ? AND role = 'user'").bind(row.user_id),
  ]);
  return json({ ok: true });
}

/** Bans the author of a comment and removes everything they've written. */
export async function banAuthor(env: Env, id: string, me: User | null) {
  admin(me);
  const row = await getComment(env, id);
  if (row.role === 'admin') throw new HttpError(400, "You can't ban yourself.");
  await env.DB.batch([
    env.DB.prepare("UPDATE users SET role = 'banned' WHERE id = ?").bind(row.user_id),
    env.DB.prepare("UPDATE comments SET status = 'removed', body = '' WHERE user_id = ? AND status IN ('visible', 'held')").bind(row.user_id),
    env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(row.user_id),
  ]);
  return json({ ok: true });
}

/** Held comments across the site, for the author to go through. */
export async function heldComments(env: Env, me: User | null) {
  admin(me);
  const { results } = await env.DB.prepare(
    `SELECT c.*, u.name, u.avatar, u.github_login, u.role FROM comments c JOIN users u ON u.id = c.user_id
     WHERE c.status = 'held' ORDER BY c.created_at DESC LIMIT 100`,
  ).all<CommentRow>();
  return json(results.map((row) => ({ post: row.post, ...present(row, me, 0) })));
}
