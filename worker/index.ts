/**
 * The site's Worker. Pages come from the static build (dist/); /api/* runs here: sign-in, comments
 * and votes, stored in D1. Pages pass through too, for one thing: Discord gets the dark share card.
 * See worker/README.md.
 */

import { currentUser, oauthCallback, oauthStart, providers, publicUser, signOut, type User } from './auth';
import { addComment, approveComment, banAuthor, countView, deleteComment, editComment, getPost, heldComments, postStats, reportComment, viewPost, voteComment, votePost } from './comments';
import { HttpError, clientIp, json, safeDecode } from './http';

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
  // Anything that writes to the database counts, including starting and finishing a sign-in. Not a
  // view: it happens on every visit, already counts once a day, and a school behind one address
  // would otherwise use up the minute that its votes and comments need.
  if ((writes && !url.pathname.endsWith('/view')) || url.pathname.startsWith('/api/auth/')) {
    const { success } = await env.WRITE_LIMIT.limit({ key: clientIp(request) });
    if (!success) throw new HttpError(429, 'Slow down a little. Try again in a minute.');
  }

  let user: Promise<User | null> | undefined;
  const me = () => (user ??= currentUser(request, env));
  const response = await route.handler({ request, env, url, me, params: route.params!.slice(1).map((param) => safeDecode(param) ?? '') });
  response.headers.set('cache-control', 'no-store');
  return response;
}

/** Not a browser someone is reading in: crawlers, link previews, feed readers, command-line tools. */
const FETCHES_ONLY = /^(?!Mozilla\/)|bot\b|crawl|spider|preview|externalhit|embed|slack|whatsapp|telegram|headless/i;

/**
 * A page from the static build. No app says which theme its reader uses, but Discord says who it
 * is when it fetches a page, and nearly everyone there reads on a dark ground: it is pointed at the
 * dark version of the page's share card (src/lib/og/). Everyone else gets the page as built.
 */
async function page(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const response = await env.ASSETS.fetch(request);
  const agent = request.headers.get('user-agent') ?? '';
  const html = response.headers.get('content-type')?.includes('text/html');
  // A browser reports its own view from the page's script (so a link fetched ahead on hover isn't
  // one). What only fetches the page, a crawler or an app drawing a preview of the link, is counted here.
  const post = new URL(request.url).pathname.match(/^\/writing\/([a-z0-9-]+)\/?$/)?.[1];
  if (post && html && response.ok && request.method === 'GET' && FETCHES_ONLY.test(agent)) {
    ctx.waitUntil(countView(request, env, post).catch((error) => console.error(error)));
  }
  const fromDiscord = /Discordbot/i.test(agent);
  if (!fromDiscord || !html) return response;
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
