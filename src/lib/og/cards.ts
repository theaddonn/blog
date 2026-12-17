/**
 * One share card per page, keyed by the page's path ("index" for the home page), in three versions
 * (CardLayout.tsx). Base.astro points og:image at `ogImagePath(path)` and X at the `x` version; the
 * Worker gives Discord the dark one. src/pages/og/[...card].png.ts renders every card listed here.
 */

import { pages, site } from '@/data/site';
import { getWriting, type Entry } from '@/lib/site';
import type { Card, Variant } from './CardLayout';

export async function getCards(): Promise<Record<string, Card>> {
  const writing = await getWriting();
  const posts = Object.fromEntries(writing.map((entry) => [`writing/${entry.id}`, postCard(entry)]));

  return {
    index: { title: site.name },
    writing: { title: pages.writing.title },
    about: { title: pages.about.title },
    404: { title: pages.notFound.title },
    privacy: { title: 'Privacy' },
    stats: { title: 'Stats' },
    ...posts,
  };
}

/**
 * Discord and X keep a card for days under its URL. Bump this when the cards' design changes, so
 * links shared after that get the new ones.
 */
const CARD_VERSION = 5;

/** The image for a page, from its path without the base: "/writing/mcb-format/" → "/og/writing/mcb-format.png?v=5". */
export function ogImagePath(pagePath: string, variant: Variant = 'light'): string {
  const key = pagePath.replace(/^\/+|\/+$/g, '') || 'index';
  return `/og/${variant === 'light' ? '' : `${variant}/`}${key}.png?v=${CARD_VERSION}`;
}

function postCard(entry: Entry): Card {
  const { title, domain, hero } = entry.data;
  return { title, area: domain, photo: hero && { path: filePath(hero.image), position: hero.position }, seed: entry.id };
}

/** Astro keeps an image's path on disk on its metadata, unlisted. */
const filePath = (image: ImageMetadata) => (image as ImageMetadata & { fsPath: string }).fsPath;
