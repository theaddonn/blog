import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { site } from '@/data/site';
import { getWriting, href } from '@/lib/site';

export async function GET(context: APIContext) {
  const writing = await getWriting();
  return rss({
    title: site.handle,
    description: site.description,
    site: new URL(href('/'), context.site),
    items: writing.map((entry) => ({
      title: entry.data.title,
      description: entry.data.description,
      pubDate: entry.data.date,
      categories: entry.data.tags,
      link: href(`/writing/${entry.id}/`),
    })),
  });
}
