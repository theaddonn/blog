/**
 * What the statistics need to know about each post, worked out when the site is built: its title,
 * how long it takes to read, and its sections in order. The dashboard (src/pages/stats.astro) is
 * built with it, and the Worker reads the same list (src/pages/stats/posts.json.ts) to name and
 * order what it reports.
 */

import { render } from 'astro:content';
import { readingOf } from '@/lib/reading';
import { getWriting, isoDate } from '@/lib/site';
import type { PostInfo } from './types';

export async function postInfos(): Promise<PostInfo[]> {
  return Promise.all(
    (await getWriting()).map(async (entry) => {
      const [{ headings }, { minutes, seconds }] = await Promise.all([render(entry), readingOf(entry)]);
      return {
        id: entry.id,
        title: entry.data.title,
        date: isoDate(entry.data.date),
        minutes,
        seconds,
        // Named as in the post's contents list: a trailing "(Verified …)" is left out there too.
        headings: headings
          .filter((heading) => heading.depth === 2)
          .map(({ slug, text }) => ({ slug, text: text.replace(/\s*\(verified[^)]*\)$/i, '') })),
      };
    }),
  );
}
