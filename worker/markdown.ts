/**
 * A page as Markdown, at the page's own address, for a program that asks for it. Claude Code, Cursor
 * and OpenCode do, with `Accept: text/markdown`; browsers don't, and never see any of this.
 */

/**
 * The file that has a page's Markdown. A post has its own copy, and llms.txt lists what the front page
 * and the list of posts do. The about page says things llms.txt doesn't, so it stays a page.
 * The same addresses are in public/_headers, which tells caches that they have two answers.
 */
function fileFor(path: string) {
  if (path === '/' || path === '/writing/') return '/llms.txt';
  const post = path.match(/^\/writing\/([a-z0-9-]+)\/$/)?.[1];
  return post && `/writing/${post}.md`;
}

/**
 * Whether Markdown is asked for by name, and HTML isn't wanted more. Level is enough: Claude Code
 * names both without a preference, and nothing that names Markdown does so by accident.
 */
function prefersMarkdown(accept: string) {
  const weights = new Map<string, number>();
  for (const part of accept.toLowerCase().split(',')) {
    const [type = '', ...parameters] = part.split(';').map((piece) => piece.trim());
    const weight = parameters.find((parameter) => parameter.startsWith('q='));
    weights.set(type, weight ? Number(weight.slice(2)) || 0 : 1);
  }
  const markdown = weights.get('text/markdown') ?? 0;
  const html = weights.get('text/html') ?? weights.get('text/*') ?? weights.get('*/*') ?? 0;
  return markdown > 0 && markdown >= html;
}

/** The page's Markdown, or nothing when the answer is the page. */
export async function asMarkdown(request: Request, env: Env): Promise<Response | undefined> {
  const file = fileFor(new URL(request.url).pathname);
  if (!file || !['GET', 'HEAD'].includes(request.method) || !prefersMarkdown(request.headers.get('accept') ?? '')) return undefined;
  const found = await env.ASSETS.fetch(new Request(new URL(file, request.url), request));
  // No post by that name. The page's address says so itself.
  if (found.status === 404) return undefined;
  const response = new Response(found.body, found);
  // llms.txt is Markdown under another name.
  response.headers.set('content-type', 'text/markdown; charset=utf-8');
  response.headers.set('content-location', file);
  response.headers.append('vary', 'Accept');
  return response;
}
