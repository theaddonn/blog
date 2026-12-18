import type { APIRoute, MarkdownHeading } from 'astro';
import { render } from 'astro:content';
import { DOMAIN_IDS, domains, type DomainId } from '@/data/domains';
import { repoUrl, type Project } from '@/data/projects';
import type { AreaDoc, PageDoc, PostDoc, ProjectDoc, SearchDoc, SearchSection } from '@/lib/search';
import { readingOf } from '@/lib/reading';
import { getProjects, getWriting, href, isoDate, kindLabel, type Entry } from '@/lib/site';

/**
 * The search index for the command menu. It's built once as a static file and fetched the first time
 * the menu is used, so post text isn't repeated inside every page.
 */
export const GET: APIRoute = async () => {
  const [writing, projects] = await Promise.all([getWriting(), getProjects()]);
  const index: SearchDoc[] = [
    ...PAGES,
    ...(await Promise.all(writing.map(postDoc))),
    ...projects.map(projectDoc),
    ...DOMAIN_IDS.map((id) => areaDoc(id, projects)),
  ];
  return new Response(JSON.stringify(index), { headers: { 'content-type': 'application/json' } });
};

const PAGES: PageDoc[] = [
  { type: 'page', key: 'page:work', title: 'work', href: href('/'), text: 'Projects, grouped by area. The front page.' },
  { type: 'page', key: 'page:writing', title: 'writing', href: href('/writing'), text: 'Posts, notes and references.' },
  { type: 'page', key: 'page:about', title: 'about', href: href('/about'), text: 'Who I am and how to reach me.' },
];

async function postDoc(entry: Entry): Promise<PostDoc> {
  const [{ headings }, { minutes }] = await Promise.all([render(entry), readingOf(entry)]);
  return {
    type: 'post',
    key: `post:${entry.id}`,
    title: entry.data.title,
    href: href(`/writing/${entry.id}`),
    text: entry.data.description,
    kind: kindLabel[entry.data.kind],
    date: isoDate(entry.data.date),
    minutes,
    domain: entry.data.domain,
    tags: entry.data.tags,
    sections: splitIntoSections(entry.body ?? '', headings),
  };
}

function projectDoc(project: Project): ProjectDoc {
  return {
    type: 'project',
    key: `project:${project.repo}`,
    title: project.name,
    href: repoUrl(project.repo),
    text: project.blurb,
    repo: project.repo,
    domain: project.domain,
    language: project.language,
    stars: project.stars,
  };
}

function areaDoc(id: DomainId, projects: Project[]): AreaDoc {
  const area = domains[id];
  return {
    type: 'area',
    key: `area:${id}`,
    // Named like everywhere else an area is a label; the full name still matches a search.
    title: area.short.toLowerCase(),
    href: `${href('/')}#area-${id}`,
    text: `${area.short} ${area.name}`,
    domain: id,
    projects: projects.filter((project) => project.domain === id).map((project) => project.name),
  };
}

/* ----------------------------------------------------------------- sections */

interface RawSection {
  heading?: string;
  lines: string[];
}

/** A post cut at its h2 and h3 headings, so a match deep in a post can link to its section. */
function splitIntoSections(markdown: string, headings: MarkdownHeading[]): SearchSection[] {
  return splitAtHeadings(markdown)
    .map(({ heading, lines }) => ({
      heading,
      id: heading ? slugOf(heading, headings) : undefined,
      text: toPlainText(lines.join('\n')),
    }))
    .filter((section) => section.heading || section.text);
}

function splitAtHeadings(markdown: string): RawSection[] {
  const sections: RawSection[] = [{ lines: [] }];
  let inCodeBlock = false;
  for (const line of markdown.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) inCodeBlock = !inCodeBlock;
    // A "## " inside a code block is a comment in some languages, not a heading.
    const heading = inCodeBlock ? null : line.match(/^#{2,3}\s+(.*)$/);
    if (heading) sections.push({ heading: toPlainText(heading[1]), lines: [] });
    else sections.at(-1)?.lines.push(line);
  }
  return sections;
}

/** The anchor Astro gave a heading. Matched loosely, since our plain text and Astro's differ in punctuation. */
function slugOf(heading: string, headings: MarkdownHeading[]): string | undefined {
  return headings.find((candidate) => looseKey(candidate.text) === looseKey(heading))?.slug;
}

const looseKey = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/* --------------------------------------------------------------- plain text */

// In order: tags have to go before the bits of markdown inside them, and whitespace is tidied last.
const MARKDOWN_TO_TEXT: [RegExp, string][] = [
  [/^(import|export) .*$/gm, ' '], // MDX imports and exports
  [/<[A-Z][\s\S]*?\/>/g, ' '], // self-closing components, which can run over several lines
  [/<\/?[a-zA-Z][^>]*>/g, ' '], // other tags; what's between them stays
  [/!\[[^\]]*\]\([^)]*\)/g, ' '], // images
  [/\[([^\]]*)\]\([^)]*\)/g, '$1'], // links, keeping their text
  [/^\s{0,3}>\s?/gm, ''], // quote markers
  [/^\s*([-*+]|\d+\.)\s+/gm, ''], // list markers
  [/^\s*\|?\s*:?-{2,}.*$/gm, ' '], // the line under a table's header
  [/\|/g, ' '], // table cell borders
  [/\*\*|__|`|\*/g, ''], // bold, italics and code marks
  [/\s+/g, ' '],
];

/** Markdown and MDX as plain text. Code stays in, since people search for type and field names. */
function toPlainText(markdown: string): string {
  return MARKDOWN_TO_TEXT.reduce((text, [pattern, replacement]) => text.replace(pattern, replacement), markdown).trim();
}
