/** Which pages have a Markdown version, and who gets it. */

/** A post's address; the group is its name. */
export const POST = /^\/writing\/([a-z0-9-]+)\/?$/;
/** The pages that list things: the front page, the writing index and the about page. */
export const LISTS = /^\/(writing\/?|about\/?)?$/;

/**
 * The Markdown a page has, for a reader that asks for it. Agents say so in `Accept` (`text/markdown`
 * before or level with HTML); no browser does. A post has its own copy, and the pages that list
 * things have llms.txt, which lists them.
 */
export function markdownFor(path: string, accept: string | null): string | undefined {
  const wants = new Map<string, number>();
  for (const part of (accept ?? '').toLowerCase().split(',')) {
    const [type, ...parameters] = part.split(';').map((piece) => piece.trim());
    const quality = parameters.find((parameter) => parameter.startsWith('q='))?.slice(2);
    if (type) wants.set(type, quality === undefined ? 1 : Number(quality) || 0);
  }
  const markdown = wants.get('text/markdown') ?? 0;
  if (!markdown || markdown < (wants.get('text/html') ?? 0)) return undefined;
  const post = path.match(POST)?.[1];
  if (post) return `/writing/${post}.md`;
  return LISTS.test(path) ? '/llms.txt' : undefined;
}
