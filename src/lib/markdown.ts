/**
 * Posts as plain Markdown, for readers that are not browsers: the `.md` copy of every post,
 * `llms-full.txt` and the feed's full text. Made from the post's own source, so there is nothing
 * to write twice: what only works on the page (imports, components, comments, local pictures) is
 * taken out or described in a line.
 */
import { domains } from '@/data/domains';
import { site } from '@/data/site';
import { isoDate, kindLabel, type Entry } from '@/lib/site';

/** A post's address, and its Markdown copy's. `origin` is the site's address (`Astro.site`). */
export const postUrl = (entry: Entry, origin: URL) => new URL(`/writing/${entry.id}/`, origin).href;
export const postMarkdownUrl = (entry: Entry, origin: URL) => new URL(`/writing/${entry.id}.md`, origin).href;

/** "BoneBatcher" → "bone batcher". */
const words = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();

/** The text of a post without what only a browser can show. */
export function bodyMarkdown(entry: Entry, origin: URL): string {
  const out: string[] = [];
  let fence = '';
  let skipUntil = '';
  for (const line of (entry.body ?? '').split('\n')) {
    const marker = line.match(/^\s*(```+|~~~+)/)?.[1];
    if (marker && (!fence || marker.startsWith(fence))) fence = fence ? '' : marker;
    if (fence || marker) {
      out.push(line);
      continue;
    }
    // The end of a component that spans lines.
    if (skipUntil) {
      if (line.includes(skipUntil)) skipUntil = '';
      continue;
    }
    if (/^(import|export)\s/.test(line)) continue;
    const component = line.match(/^<([A-Z][A-Za-z0-9]*)\b/)?.[1];
    if (component) {
      out.push(`*(Figure on the web page: ${words(component)}.)*`);
      if (!/\/>\s*$/.test(line) && !line.includes(`</${component}>`)) skipUntil = `</${component}>`;
      continue;
    }
    out.push(
      line
        .replace(/\{\/\*.*?\*\/\}/g, '')
        // A picture kept with the post can't be reached from here; its description can.
        .replace(/!\[([^\]]*)\]\((?!https?:)[^)]*\)/g, (_, alt: string) => (alt ? `*(Picture: ${alt}.)*` : ''))
        .replace(/\]\(\/(?!\/)/g, `](${origin.origin}/`),
    );
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** A post as a Markdown document: its title, the facts about it, then its text. */
export function postMarkdown(entry: Entry, origin: URL): string {
  const { data } = entry;
  const facts = [
    `Published ${isoDate(data.date)}${data.updated ? `, updated ${isoDate(data.updated)}` : ''}`,
    `${kindLabel[data.kind]} in ${domains[data.domain].name.toLowerCase()}`,
    data.tags.length ? `Tags: ${data.tags.join(', ')}` : '',
    `By ${site.name} (${site.handle})`,
    `Web page: ${postUrl(entry, origin)}`,
  ].filter(Boolean);
  return [`# ${data.title}`, `> ${data.description}`, facts.map((fact) => `- ${fact}`).join('\n'), bodyMarkdown(entry, origin)].join('\n\n') + '\n';
}
