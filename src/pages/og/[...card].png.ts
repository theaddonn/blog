import type { APIRoute, GetStaticPaths } from 'astro';
import { VARIANTS, type Card, type Variant } from '@/lib/og/CardLayout';
import { getCards } from '@/lib/og/cards';
import { renderCard } from '@/lib/og/render';

/**
 * The share card images: every page's card in each version, the light one at /og/<page>.png and
 * the others under /og/dark/ and /og/x/. See src/lib/og/cards.ts.
 */
export const getStaticPaths = (async () => {
  const cards = await getCards();
  return VARIANTS.flatMap((variant) =>
    Object.entries(cards).map(([path, card]) => ({ params: { card: variant === 'light' ? path : `${variant}/${path}` }, props: { card, variant } })),
  );
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ card: Card; variant: Variant }> = async ({ props }) =>
  new Response(new Uint8Array(await renderCard(props.card, props.variant)), { headers: { 'Content-Type': 'image/png' } });
