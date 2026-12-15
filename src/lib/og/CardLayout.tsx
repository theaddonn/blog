/**
 * The share card's layout, done by satori (flexbox only, inline styles).
 *
 * Every card is the same: the title at the top left in the site's own type, the site's name at the
 * bottom left, and a picture on the right. The picture is a post's hero, or else the site's dots:
 * in the post's area colour, or in every colour for pages that aren't posts. No labels: at the size
 * a chat shows a card, small type can't be read, and the chat prints the facts itself.
 *
 * A card comes in three versions (see `Variant`), because no app says which theme its reader uses.
 */

import { site } from '@/data/site';
import type { DomainId } from '@/data/domains';
import type { Tone } from '@/lib/halftone';

export interface Card {
  title: string;
  /** The area a post belongs to: its dots are that colour. Without one the dots are every colour. */
  area?: DomainId;
  /** The post's hero picture on disk, and which part to keep when cropping (CSS object-position). */
  photo?: { path: string; position: string };
  /** What picks the pattern of a post's dots when it has no picture: its id, as on the site. */
  seed?: string;
}

/**
 * `light` is the site's light page, for everywhere. `dark` is its dark page, for Discord, where
 * nearly everyone reads on a dark ground. `x` is the dark one without the site's name: X lays its
 * own title label over that corner and prints the domain under the card.
 */
export const VARIANTS = ['light', 'dark', 'x'] as const;
export type Variant = (typeof VARIANTS)[number];
export const toneOf = (variant: Variant): Tone => (variant === 'light' ? 'light' : 'dark');

export const CARD = { width: 1200, height: 630 } as const;
const MARGIN = 40;
/** The picture's box; render.tsx crops or draws to exactly this. */
export const PICTURE = { width: 600, height: CARD.height - 2 * MARGIN } as const;

// The page colours from global.css, for each tone.
export const TONES = {
  light: { paper: '#fcfcfb', sunken: '#f1f1ef', ink: '#131315', line: '#e4e4e2' },
  dark: { paper: '#101012', sunken: '#19191c', ink: '#eeeeef', line: '#27272b' },
} as const;

interface LayoutProps {
  card: Card;
  variant: Variant;
  /** The cropped hero or the drawn dots, as a data URI. */
  picture: string;
  /** A hero and a post's dots sit in a frame, like pictures on the site; the dots in every colour sit straight on the card. */
  framed: boolean;
}

export function CardLayout({ card, variant, picture, framed }: LayoutProps) {
  const tone = TONES[toneOf(variant)];
  // Placed by hand: satori adds padding to a box's size, so the margin is in the positions.
  const words = { position: 'absolute', left: MARGIN, width: CARD.width - 2 * MARGIN - PICTURE.width - 48, display: 'flex' } as const;
  return (
    <div style={{ width: CARD.width, height: CARD.height, display: 'flex', position: 'relative', background: tone.paper, color: tone.ink, fontFamily: 'Hanken Grotesk' }}>
      <div style={{ ...words, top: MARGIN }}>
        <span style={{ fontWeight: 600, textWrap: 'balance', ...titleSize(card.title) }}>{card.title}</span>
      </div>
      {variant !== 'x' && (
        <div style={{ ...words, bottom: MARGIN - 4 }}>
          <span style={{ fontSize: 26, fontWeight: 600, letterSpacing: -0.5 }}>{site.handle}</span>
        </div>
      )}
      <img
        src={picture}
        width={PICTURE.width}
        height={PICTURE.height}
        style={{ position: 'absolute', right: MARGIN, top: MARGIN, ...(framed && { borderRadius: 16, border: `1px solid ${tone.line}` }) }}
      />
    </div>
  );
}

/**
 * A page's name is set like the name on the home page; a post's title at a tenth of the card's
 * height, which is what stays readable at the size a chat shows it.
 */
function titleSize(title: string) {
  return title.length <= 12
    ? { fontSize: 124, lineHeight: 0.9, letterSpacing: -5.6, marginLeft: -6 }
    : { fontSize: 60, lineHeight: 1.1, letterSpacing: -1.8 };
}
