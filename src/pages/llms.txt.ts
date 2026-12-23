import type { APIRoute } from 'astro';
import { DOMAIN_IDS, domains } from '@/data/domains';
import { repoUrl } from '@/data/projects';
import { site } from '@/data/site';
import { postMarkdownUrl } from '@/lib/markdown';
import { getProjects, getWriting, isoDate, kindLabel } from '@/lib/site';

/**
 * llms.txt (llmstxt.org): what this site is and where its text is, for language models and agents.
 * Written from the same data as the pages, so it is never out of date.
 */
export const GET: APIRoute = async ({ site: origin }) => {
  const [writing, projects] = await Promise.all([getWriting(), getProjects()]);
  const at = (path: string) => new URL(path, origin).href;

  const posts = writing.map(
    (entry) =>
      `- [${entry.data.title}](${postMarkdownUrl(entry, origin!)}): ${entry.data.description} (${kindLabel[entry.data.kind].toLowerCase()}, ${domains[entry.data.domain].name.toLowerCase()}, ${isoDate(entry.data.updated ?? entry.data.date)})`,
  );
  const work = DOMAIN_IDS.flatMap((id) => {
    const inArea = projects.filter((project) => project.domain === id);
    if (!inArea.length) return [];
    return [`### ${domains[id].name}`, ...inArea.map((project) => `- [${project.name}](${repoUrl(project.repo)}): ${project.blurb}${project.language ? ` (${project.language})` : ''}`), ''];
  });

  const text = [
    `# ${site.handle}`,
    `> ${site.description}`,
    `${site.name} goes by ${site.handle} online, and sums the work up like this: “${site.intro}” This is ${site.name}'s own site: open-source work grouped by area, and technical writing (posts, short notes and reference documents). Every piece of writing is also there as Markdown: at its address with \`.md\` in place of the last slash, or at the address itself when the request says \`Accept: text/markdown\`. Contact: ${site.email}.`,
    '## Writing',
    posts.join('\n'),
    '## Work',
    'Open-source projects, by area. Each links to its repository.',
    work.join('\n').trim(),
    '## Pages',
    [
      `- [Home](${at('/')}): the projects by area and the latest writing`,
      `- [Writing](${at('/writing/')}): every post, note and reference`,
      `- [About](${at('/about/')}): who ${site.name} is and how to get in touch`,
    ].join('\n'),
    '## Optional',
    [
      `- [All writing in one file](${at('/llms-full.txt')}): the full text of every post, as Markdown`,
      `- [Feed](${at('/rss.xml')}): RSS, with full text`,
      `- [Search index](${at('/search.json')}): JSON, every post's text by section, the projects and the areas`,
      ...Object.entries(site.links).map(([name, url]) => `- [${name}](${url})`),
    ].join('\n'),
  ].join('\n\n');

  return new Response(text + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
