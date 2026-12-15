import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { site } from '@/data/site';
import { bodyMarkdown } from '@/lib/markdown';
import { getWriting, href } from '@/lib/site';

/** The feed, with every post's full text (its Markdown copy as HTML), so a reader never has to leave it. */
export async function GET(context: APIContext) {
  const writing = await getWriting();
  const origin = context.site!;
  return rss({
    title: site.handle,
    description: site.description,
    site: new URL(href('/'), origin),
    customData: '<language>en</language>',
    items: writing.map((entry) => ({
      title: entry.data.title,
      description: entry.data.description,
      pubDate: entry.data.date,
      categories: entry.data.tags,
      author: `${site.email} (${site.name})`,
      link: href(`/writing/${entry.id}/`),
      content: renderToStaticMarkup(createElement(Markdown, { remarkPlugins: [remarkGfm] }, bodyMarkdown(entry, origin))),
    })),
  });
}
