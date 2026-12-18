import { getCollection, type CollectionEntry } from 'astro:content';
import { projects, type Project } from '@/data/projects';
import { fetchGitHub, liveOr } from '@/lib/live';

export { isoDate } from '@/lib/format';

export type Entry = CollectionEntry<'writing'>;

/** Prefix an internal path with the configured base ("/" or "/blog"). */
export function href(path = '/'): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}${path.startsWith('/') ? path : `/${path}`}` || '/';
}

/** All posts, newest first. Drafts show up in dev so you can see them while writing. */
export async function getWriting(): Promise<Entry[]> {
  const entries = await getCollection('writing', ({ data }) => import.meta.env.DEV || !data.draft);
  return entries.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

const WORDS_PER_MINUTE = 220;

/** How long a post takes to read, in seconds. Code blocks don't count: nobody reads them at reading speed. */
export function readingSeconds(body: string | undefined): number {
  const prose = (body ?? '').replace(/```[\s\S]*?```/g, ' ');
  const words = prose.split(/\s+/).filter(Boolean).length;
  return Math.round((words / WORDS_PER_MINUTE) * 60);
}

/** The same in whole minutes, as it is written on the post. */
export function readingMinutes(body: string | undefined): number {
  return Math.max(1, Math.round(readingSeconds(body) / 60));
}

export const kindLabel = { post: 'Post', note: 'Note', reference: 'Reference' } as const;

let projectsCache: Promise<Project[]> | undefined;

/** Projects with live star counts. Each one keeps its number from `data/projects.ts` if its fetch fails. */
export function getProjects(): Promise<Project[]> {
  projectsCache ??= Promise.all(projects.map((project) => liveOr(project, () => withLiveStars(project))));
  return projectsCache;
}

async function withLiveStars(project: Project): Promise<Project> {
  const { stargazers_count } = await fetchGitHub<{ stargazers_count?: number }>(`/repos/${project.repo}`);
  if (typeof stargazers_count !== 'number') throw new Error(`${project.repo}: no star count`);
  return { ...project, stars: stargazers_count };
}
