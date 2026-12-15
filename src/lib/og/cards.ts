/**
 * One share card per page, keyed by the page's path ("index" for the home page). Base.astro points
 * og:image at `ogImagePath(path)`, and src/pages/og/[...card].png.ts renders every card listed here.
 */

import { areaColor, domains } from '@/data/domains';
import { pages, site } from '@/data/site';
import { getStats } from '@/lib/reach';
import { getWriting, kindLabel, type Entry } from '@/lib/site';
import { COLORS, type Card } from './CardLayout';

export async function getCards(): Promise<Record<string, Card>> {
  const writing = await getWriting();
  const posts = Object.fromEntries(writing.map((entry) => [`writing/${entry.id}`, postCard(entry)]));

  return {
    index: await homeCard(),
    writing: { eyebrow: 'writing', title: pages.writing.title, subtitle: countByKind(writing).join(' · '), stipple: { seed: 'writing', color: COLORS.accent } },
    about: { eyebrow: 'about', title: pages.about.title, subtitle: site.tagline, stipple: { seed: 'about', color: COLORS.accent } },
    404: { eyebrow: '404', title: pages.notFound.title, stipple: { seed: '404', color: COLORS.accent } },
    ...posts,
  };
}

/**
 * Discord and X keep a card for days under its URL. Bump this when the cards' design changes, so
 * links shared after that get the new ones.
 */
const CARD_VERSION = 4;

/** The image for a page, from its path without the base: "/writing/mcb-format/" → "/og/writing/mcb-format.png?v=3". */
export function ogImagePath(pagePath: string): string {
  const key = pagePath.replace(/^\/+|\/+$/g, '') || 'index';
  return `/og/${key}.png?v=${CARD_VERSION}`;
}

async function homeCard(): Promise<Card> {
  const stats = await getStats();
  return {
    eyebrow: site.tagline.split(' · ')[0]!,
    title: site.name,
    subtitle: stats.map(({ value, label, short }) => `${value} ${short ?? label}`).join(' · '),
    stipple: { seed: 'index', color: COLORS.accent },
  };
}

function postCard(entry: Entry): Card {
  const { title, kind, domain, hero } = entry.data;
  return {
    eyebrow: `${kindLabel[kind].toLowerCase()} · ${domains[domain].short.toLowerCase()}`,
    title,
    area: domain,
    photo: hero && { path: filePath(hero.image), position: hero.position },
    stipple: { seed: entry.id, color: areaColor(domain, 'light') },
  };
}

/** Astro keeps an image's path on disk on its metadata, unlisted. */
const filePath = (image: ImageMetadata) => (image as ImageMetadata & { fsPath: string }).fsPath;

function countByKind(writing: Entry[]): string[] {
  return (Object.keys(kindLabel) as (keyof typeof kindLabel)[]).flatMap((kind) => {
    const count = writing.filter((entry) => entry.data.kind === kind).length;
    return count ? [`${count} ${kindLabel[kind].toLowerCase()}${count === 1 ? '' : 's'}`] : [];
  });
}
