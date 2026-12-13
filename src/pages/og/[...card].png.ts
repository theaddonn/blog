import type { APIRoute, GetStaticPaths } from 'astro';
import type { Card } from '@/lib/og/CardLayout';
import { getCards } from '@/lib/og/cards';
import { renderCard } from '@/lib/og/render';

/** The share card images, one per page. See src/lib/og/cards.ts. */
export const getStaticPaths = (async () => {
  const cards = await getCards();
  return Object.entries(cards).map(([path, card]) => ({ params: { card: path }, props: { card } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ card: Card }> = async ({ props }) =>
  new Response(new Uint8Array(await renderCard(props.card)), { headers: { 'Content-Type': 'image/png' } });
