import type { APIRoute, GetStaticPaths } from 'astro';
import { postMarkdown } from '@/lib/markdown';
import { getWriting, type Entry } from '@/lib/site';

/** Every post as Markdown at its own address with `.md` on the end, for agents and anyone who prefers plain text. */
export const getStaticPaths = (async () => (await getWriting()).map((entry) => ({ params: { slug: entry.id }, props: { entry } }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ entry: Entry }> = ({ props, site }) =>
  new Response(postMarkdown(props.entry, site!), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
