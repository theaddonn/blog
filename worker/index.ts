/**
 * The site's Worker. Pages come from the static build (dist/); /api/* runs here: sign-in, comments
 * and votes, stored in D1. Pages pass through too, for one thing: Discord gets the dark share card.
 * See worker/README.md.
 */

import { currentUser, oauthCallback, oauthStart, providers, publicUser, signOut, type User } from './auth';
import { addComment, approveComment, banAuthor, countView, deleteComment, editComment, getPost, heldComments, postStats, reportComment, viewPost, voteComment, votePost } from './comments';
import { HttpError, clientIp, json, safeDecode } from './http';
import { LISTS, markdownFor, POST } from './markdown';
import { classify, logFetch, recordHit, stats, updateHit, type Kind } from './stats';

type Handler = (context: { request: Request; env: Env; url: URL; me: () => Promise<User | null>; params: string[] }) => Promise<Response>;

const routes: [method: string, path: RegExp, handler: Handler][] = [
  ['GET', /^\/api\/me$/, async ({ env, me }) => {
    const user = await me();
    return json({
      me: user && publicUser(user),
      github: providers.github.ready(env),
      discord: providers.discord.ready(env),
    });
  }],
  ['POST', /^\/api\/auth\/signout$/, ({ request, env }) => signOut(request, env)],
  ['GET', /^\/api\/auth\/(github|discord)$/, ({ url, env, params: [name] }) => oauthStart(providers[name as 'github'], url, env)],
  ['GET', /^\/api\/auth\/(github|discord)\/callback$/, ({ request, url, env, params: [name] }) => oauthCallback(providers[name as 'github'], request, url, env)],

  ['GET', /^\/api\/posts$/, ({ env }) => postStats(env)],
  ['GET', /^\/api\/posts\/([^/]+)$/, async ({ request, env, me, params: [post] }) => getPost(request, env, post, await me())],
  ['POST', /^\/api\/posts\/([^/]+)\/vote$/, async ({ request, env, me, params: [post] }) => votePost(request, env, post, await me())],
  ['POST', /^\/api\/posts\/([^/]+)\/view$/, ({ request, env, params: [post] }) => viewPost(request, env, post)],
  ['POST', /^\/api\/posts\/([^/]+)\/comments$/, async ({ request, env, me, params: [post] }) => addComment(request, env, post, await me())],

  ['PATCH', /^\/api\/comments\/([^/]+)$/, async ({ request, env, me, params: [id] }) => editComment(request, env, id, await me())],
  ['DELETE', /^\/api\/comments\/([^/]+)$/, async ({ env, me, params: [id] }) => deleteComment(env, id, await me())],
  ['POST', /^\/api\/comments\/([^/]+)\/vote$/, async ({ request, env, me, params: [id] }) => voteComment(request, env, id, await me())],
  ['POST', /^\/api\/comments\/([^/]+)\/report$/, async ({ env, me, params: [id] }) => reportComment(env, id, await me())],
  ['POST', /^\/api\/comments\/([^/]+)\/approve$/, async ({ env, me, params: [id] }) => approveComment(env, id, await me())],
  ['POST', /^\/api\/comments\/([^/]+)\/ban$/, async ({ env, me, params: [id] }) => banAuthor(env, id, await me())],
  ['GET', /^\/api\/held$/, async ({ env, me }) => heldComments(env, await me())],

  // Statistics for the author: a page reporting its own view, adding to it, and the numbers themselves.
  ['POST', /^\/api\/hit$/, ({ request, env, me }) => recordHit(request, env, me)],
  ['POST', /^\/api\/hit\/([^/]+)$/, ({ request, env, params: [id] }) => updateHit(request, env, id ?? '')],
  ['GET', /^\/api\/stats$/, ({ request, env, url, me }) => stats(request, env, url, me)],
];

async function handle(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const match = routes
    .map(([method, path, handler]) => ({ method, handler, params: url.pathname.match(path) }))
    .filter((route) => route.params);
  if (match.length === 0) throw new HttpError(404, 'Not found.');
  const route = match.find((candidate) => candidate.method === request.method);
  if (!route) throw new HttpError(405, 'Method not allowed.');

  const writes = request.method !== 'GET';
  // Writes only from the site's own pages (cookies are SameSite=Lax, this covers the rest of CSRF).
  if (writes && request.headers.get('origin') !== env.SITE_ORIGIN) throw new HttpError(403, 'Wrong origin.');
  if (/^\/api\/(hit|stats)(\/|$)/.test(url.pathname)) {
    // The statistics have a limit of their own: reading a page mustn't use up the minute that votes
    // and comments need, and guessing at the token mustn't be free.
    const { success } = await env.STATS_LIMIT.limit({ key: clientIp(request) });
    if (!success) throw new HttpError(429, 'Slow down a little.');
  } else if ((writes && !url.pathname.endsWith('/view')) || url.pathname.startsWith('/api/auth/')) {
    // Anything that writes to the database counts, including starting and finishing a sign-in. Not a
    // view: it happens on every visit, already counts once in 12 hours, and a school behind one
    // address would otherwise use up the minute that its votes and comments need.
    const { success } = await env.WRITE_LIMIT.limit({ key: clientIp(request) });
    if (!success) throw new HttpError(429, 'Slow down a little. Try again in a minute.');
  }

  let user: Promise<User | null> | undefined;
  const me = () => (user ??= currentUser(request, env));
  const response = await route.handler({ request, env, url, me, params: route.params!.slice(1).map((param) => safeDecode(param) ?? '') });
  response.headers.set('cache-control', 'no-store');
  // An answer is what its content type says it is, never something a browser may guess at.
  response.headers.set('x-content-type-options', 'nosniff');
  return response;
}

/** What a path outside /api is, for the statistics. */
function kindOf(path: string, response: Response): Kind | undefined {
  if (path === '/rss.xml') return 'feed';
  if (path === '/llms.txt' || path === '/llms-full.txt') return 'llms';
  if (path.endsWith('.md')) return response.ok ? 'markdown' : undefined;
  if (!response.headers.get('content-type')?.includes('text/html')) return undefined;
  return response.status === 404 ? 'missing' : response.ok ? 'page' : undefined;
}

/**
 * A page (or the feed, or a post's Markdown) from the static build. Two things happen on the way.
 * What only fetches, a crawler or an app drawing a preview of a link, is counted and logged here; a
 * browser reports its own view from the page's script, so a link fetched ahead on hover isn't one.
 * And no app says which theme its reader uses, but Discord says who it is, and nearly everyone there
 * reads on a dark ground: it is pointed at the dark version of the page's share card (src/lib/og/).
 */
/** The site's author, signed in. Only a request that carries a session costs a look at it. */
async function isAuthor(request: Request, env: Env) {
  if (!/(^|;\s*)sid=/.test(request.headers.get('cookie') ?? '')) return false;
  try {
    return (await currentUser(request, env))?.role === 'admin';
  } catch {
    return false;
  }
}

/** The same request, asking for the page whatever the browser already holds: a page that is added to has to arrive whole. */
function afresh(request: Request) {
  const headers = new Headers(request.headers);
  headers.delete('if-none-match');
  headers.delete('if-modified-since');
  return new Request(request, { headers });
}

/**
 * What the author gets and nobody else does: a link to the statistics in the header and the footer,
 * and on a post a link to that post's. Added here, on the way out, so nothing about it is in the
 * pages or the scripts that everyone is sent.
 */
function forAuthor(response: Response, post: string | undefined) {
  const link = (address: string, classes: string, words = 'stats') => `<a href="${address}" data-astro-reload class="${classes}">${words}</a>`;
  const headers = new Headers(response.headers);
  headers.set('cache-control', 'private, no-store');
  headers.delete('etag');
  headers.delete('last-modified');
  let page = new HTMLRewriter()
    .on('header nav[aria-label="Main"]', {
      element(nav) {
        // Not on a phone, where the header has no room left; the footer has it there.
        nav.append(link('/stats/', 'nav-link hit inline-flex h-11 items-center text-sm text-mute transition-colors hover:text-ink max-sm:hidden', '<span>stats</span>'), { html: true });
      },
    })
    .on('footer ul', {
      element(list) {
        list.append(`<li>${link('/stats/', 'link tap')}</li>`, { html: true });
      },
    });
  if (post) {
    page = page.on('article .post-meta .meta-row', {
      element(row) {
        row.append(`<span class="meta-item">${link(`/stats/?post=${post}`, 'link')}</span>`, { html: true });
      },
    });
  }
  return page.transform(new Response(response.body, { status: response.status, headers }));
}

async function page(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(request.url);
  const author = await isAuthor(request, env);
  // The statistics page is there for its author. To anyone else the address has no page.
  const hidden = /^\/stats(\/|\.|$)/.test(url.pathname) && !author;
  const reads = request.method === 'GET' || request.method === 'HEAD';
  const markdown = reads ? markdownFor(url.pathname, request.headers.get('accept')) : undefined;
  const copy = markdown ? await env.ASSETS.fetch(new Request(new URL(markdown, url), { method: request.method, headers: request.headers })) : undefined;
  // Not there (no post by that name): then the page's own answer.
  const asMarkdown = copy && copy.status !== 404 ? markdown : undefined;
  const asked = hidden ? new Request(new URL('/-/no-such-page', url), { headers: request.headers }) : author ? afresh(request) : request;
  let response = asMarkdown ? copy! : await env.ASSETS.fetch(asked);
  // Two answers at one address: whoever keeps one has to know which it was.
  if (POST.test(url.pathname) || LISTS.test(url.pathname)) {
    response = new Response(response.body, response);
    response.headers.append('vary', 'accept');
    if (asMarkdown) {
      response.headers.set('content-location', asMarkdown);
      // llms.txt is Markdown under another name.
      response.headers.set('content-type', 'text/markdown; charset=utf-8');
    }
  }
  // No further than a user-agent can sensibly be long: the patterns it is matched against are many.
  const agent = (request.headers.get('user-agent') ?? '').slice(0, 512);
  const kind = request.method === 'GET' ? kindOf(asMarkdown ?? url.pathname, response) : undefined;
  if (kind) {
    const quietly = (work: Promise<unknown>) => ctx.waitUntil(work.catch((error) => console.error(error)));
    // Asked for at the post's own address, its Markdown is a view of the post like the page is.
    const post = kind === 'page' || asMarkdown ? url.pathname.match(POST)?.[1] : undefined;
    if (post && classify(agent).class !== 'person') quietly(countView(request, env, post));
    quietly(logFetch(request, env, kind, url));
  }
  if (author && response.headers.get('content-type')?.includes('text/html')) return forAuthor(response, kind === 'page' ? url.pathname.match(POST)?.[1] : undefined);
  if (kind !== 'page' || !/Discordbot/i.test(agent)) return response;
  return new HTMLRewriter()
    .on('meta[property="og:image"], meta[name="twitter:image"]', {
      element(meta) {
        const light = meta.getAttribute('content')?.replace('/og/x/', '/og/');
        if (light) meta.setAttribute('content', light.replace('/og/', '/og/dark/'));
      },
    })
    .transform(response);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return page(request, env, ctx);
    try {
      return await handle(request, env);
    } catch (error) {
      if (error instanceof HttpError) return json({ error: error.message }, { status: error.status, headers: { 'cache-control': 'no-store' } });
      console.error(error);
      return json({ error: 'Something broke on our side. Try again?' }, { status: 500 });
    }
  },
} satisfies ExportedHandler<Env>;
