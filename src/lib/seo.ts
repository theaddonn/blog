/**
 * What the pages say about themselves to machines: structured data (schema.org, as JSON-LD) for
 * search engines and agents. Built from the same data as the pages, so nothing is written twice.
 */
import { DOMAIN_IDS, domains } from '@/data/domains';
import { repoUrl, type Project } from '@/data/projects';
import { pages, site } from '@/data/site';
import { ogImagePath } from '@/lib/og/cards';
import { href, readingMinutes, type Entry } from '@/lib/site';

type Thing = Record<string, unknown>;

const at = (path: string, origin: URL) => new URL(href(path), origin).href;
const personId = (origin: URL) => `${at('/', origin)}#person`;
const siteId = (origin: URL) => `${at('/', origin)}#site`;
const blogId = (origin: URL) => `${at('/writing/', origin)}#blog`;

/** On every page: the site, and the person it belongs to. */
export function siteSchema(origin: URL, projects: Project[]): Thing[] {
  const languages = [...new Set(projects.flatMap((project) => (project.language ? [project.language] : [])))];
  return [
    {
      '@type': 'WebSite',
      '@id': siteId(origin),
      url: at('/', origin),
      name: site.handle,
      alternateName: site.name,
      description: site.description,
      inLanguage: 'en',
      publisher: { '@id': personId(origin) },
    },
    {
      '@type': 'Person',
      '@id': personId(origin),
      name: site.name,
      alternateName: site.handle,
      url: at('/', origin),
      description: site.description,
      email: `mailto:${site.email}`,
      sameAs: Object.values(site.links),
      knowsAbout: [...DOMAIN_IDS.map((id) => domains[id].name), ...languages],
    },
  ];
}

/** The home page: the projects, as a list. */
export function homeSchema(origin: URL, projects: Project[]): Thing[] {
  return [
    {
      '@type': 'ItemList',
      '@id': `${at('/', origin)}#work`,
      name: 'Open-source work',
      numberOfItems: projects.length,
      itemListElement: projects.map((project, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'SoftwareSourceCode',
          name: project.name,
          description: project.blurb,
          codeRepository: repoUrl(project.repo),
          url: repoUrl(project.repo),
          ...(project.language && { programmingLanguage: project.language }),
          about: domains[project.domain].name,
        },
      })),
    },
  ];
}

/** The about page: a profile of the person. */
export function aboutSchema(origin: URL): Thing[] {
  return [
    { '@type': 'ProfilePage', '@id': at('/about/', origin), url: at('/about/', origin), name: pages.about.title, mainEntity: { '@id': personId(origin) }, isPartOf: { '@id': siteId(origin) } },
    crumbs(origin, [[pages.about.title, '/about/']]),
  ];
}

/** The writing index: a blog and its posts. */
export function writingSchema(origin: URL, writing: Entry[]): Thing[] {
  return [
    {
      '@type': 'Blog',
      '@id': blogId(origin),
      url: at('/writing/', origin),
      name: `${pages.writing.title} · ${site.handle}`,
      description: pages.writing.description,
      inLanguage: 'en',
      author: { '@id': personId(origin) },
      isPartOf: { '@id': siteId(origin) },
      blogPost: writing.map((entry) => ({
        '@type': articleType(entry),
        '@id': `${at(`/writing/${entry.id}/`, origin)}#article`,
        headline: entry.data.title,
        url: at(`/writing/${entry.id}/`, origin),
        datePublished: entry.data.date.toISOString(),
      })),
    },
    crumbs(origin, [[pages.writing.title, '/writing/']]),
  ];
}

/** A post: an article with its dates, its author, its picture and its place in the site. */
export function postSchema(origin: URL, entry: Entry): Thing[] {
  const { data } = entry;
  const url = at(`/writing/${entry.id}/`, origin);
  const words = (entry.body ?? '').split(/\s+/).filter(Boolean).length;
  return [
    {
      '@type': articleType(entry),
      '@id': `${url}#article`,
      mainEntityOfPage: url,
      url,
      headline: data.title,
      description: data.description,
      datePublished: data.date.toISOString(),
      dateModified: (data.updated ?? data.date).toISOString(),
      author: { '@id': personId(origin) },
      publisher: { '@id': personId(origin) },
      image: [new URL(href(ogImagePath(`/writing/${entry.id}/`)), origin).href],
      articleSection: domains[data.domain].name,
      ...(data.tags.length && { keywords: data.tags.join(', ') }),
      wordCount: words,
      timeRequired: `PT${readingMinutes(entry.body)}M`,
      inLanguage: 'en',
      isPartOf: { '@id': blogId(origin) },
      ...(data.source && { isBasedOn: data.source.url }),
    },
    crumbs(origin, [
      [pages.writing.title, '/writing/'],
      [data.title, `/writing/${entry.id}/`],
    ]),
  ];
}

/** A reference document is a technical article; a post or a note is a blog post. */
const articleType = (entry: Entry) => (entry.data.kind === 'reference' ? 'TechArticle' : 'BlogPosting');

/** Where a page is in the site: home, then the trail given. */
function crumbs(origin: URL, trail: [name: string, path: string][]): Thing {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [['Home', '/'] as [string, string], ...trail].map(([name, path], index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: at(path, origin),
    })),
  };
}

/** The `<script type="application/ld+json">` text for a page's things. */
export function jsonLd(things: Thing[]): string {
  // "<" escaped, so nothing in a title can end the script early.
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': things }).replace(/</g, '\\u003c');
}
