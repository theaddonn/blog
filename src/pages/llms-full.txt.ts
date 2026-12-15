import type { APIRoute } from 'astro';
import { site } from '@/data/site';
import { postMarkdown } from '@/lib/markdown';
import { getWriting } from '@/lib/site';

/** Every post's full text in one Markdown file, newest first: the long companion to llms.txt. */
export const GET: APIRoute = async ({ site: origin }) => {
  const writing = await getWriting();
  const text = [`# ${site.handle}: all writing`, `> ${site.description}`, ...writing.map((entry) => postMarkdown(entry, origin!).trim())].join('\n\n---\n\n');
  return new Response(text + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
