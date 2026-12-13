/**
 * "users reached" on the home page: stars, plus downloads from GitHub releases, crates.io and PyPI, plus
 * Marketplace sales estimated from the rating count.
 * Fetched at build time; any source that fails falls back to its number in `data/reach.ts`.
 */
import { projects } from '@/data/projects';
import { reach } from '@/data/reach';
import { fetchGitHub, fetchJson, liveOr } from '@/lib/live';
import { getProjects } from '@/lib/site';

import { compact } from '@/lib/format';

type Reach = { total: number; parts: Record<string, number> };

export interface Stat {
  value: string | number;
  label: string;
  /** Shown on hover: how the number was worked out. */
  note?: string;
  /** A shorter label where space is tight, like the share card. */
  short?: string;
}

/** The numbers under the intro on the home page, also printed on its share card. */
export async function getStats(): Promise<Stat[]> {
  const [projectList, reached] = await Promise.all([getProjects(), getReach()]);
  return [
    { value: projectList.length, label: 'projects' },
    { value: compact(reached.parts.stars), label: 'stars on github', short: 'stars' },
    {
      value: compact(reached.total),
      label: 'users reached',
      note: 'Estimate: stars, downloads across all releases (GitHub, crates.io, PyPI) and Marketplace sales estimated from ratings.',
    },
  ];
}

let reachCache: Promise<Reach> | undefined;

export function getReach(): Promise<Reach> {
  reachCache ??= countReach();
  return reachCache;
}

async function countReach(): Promise<Reach> {
  const [stars, releases, crates, pypi] = await Promise.all([
    getProjects().then((list) => sum(list.map((p) => p.stars))),
    liveCount(reach.releaseDownloads, releaseDownloads),
    liveCount(reach.crateDownloads, crateDownloads),
    liveCount(reach.pypiDownloads, pypiDownloads),
  ]);
  const marketplace = Math.round(reach.marketplaceRatings / reach.ratingRate);
  const parts = { stars, releases, crates, pypi, marketplace };
  return { total: sum(Object.values(parts)), parts };
}

/** Like `liveOr`, but a count of 0 also counts as failed: it means the API answered with nothing, not that nobody came. */
function liveCount(fallback: number, count: () => Promise<number>): Promise<number> {
  return liveOr(fallback, async () => {
    const n = await count();
    if (n <= 0) throw new Error('got an empty count');
    return n;
  });
}

async function releaseDownloads(): Promise<number> {
  return sum(await Promise.all(projects.map(({ repo }) => repoReleaseDownloads(repo))));
}

// GitHub pages releases 100 at a time. The page cap is only there so a bad response can't loop forever.
const RELEASES_PER_PAGE = 100;
const MAX_RELEASE_PAGES = 20;

async function repoReleaseDownloads(repo: string): Promise<number> {
  let total = 0;
  for (let page = 1; page <= MAX_RELEASE_PAGES; page++) {
    const releases = await fetchGitHub<{ assets: { download_count: number }[] }[]>(
      `/repos/${repo}/releases?per_page=${RELEASES_PER_PAGE}&page=${page}`,
    );
    total += sum(releases.flatMap((release) => release.assets.map((asset) => asset.download_count)));
    if (releases.length < RELEASES_PER_PAGE) break;
  }
  return total;
}

async function crateDownloads(): Promise<number> {
  const { crates } = await fetchJson<{ crates: { downloads: number }[] }>(
    `https://crates.io/api/v1/crates?user_id=${reach.cratesUser}&per_page=100`,
  );
  return sum(crates.map((crate) => crate.downloads));
}

async function pypiDownloads(): Promise<number> {
  const totals = await Promise.all(
    reach.pypi.map(async (name) => {
      const { total_downloads } = await fetchJson<{ total_downloads: number }>(`https://pepy.tech/api/v2/projects/${name}`);
      return total_downloads;
    }),
  );
  return sum(totals);
}

function sum(numbers: number[]): number {
  return numbers.reduce((total, n) => total + n, 0);
}
