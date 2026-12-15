/**
 * The share card's layout, done by satori (flexbox only, inline styles).
 *
 * Built for how cards are actually seen: about 400px wide in Discord, and on X with nothing but the
 * image (X shows no title, only the domain over the bottom left corner). So the title is on the
 * card, and little else; the description already shows as text wherever there's room for it.
 *
 * Every card is the same: the title on the left and a picture on the right, framed like a figure.
 * The picture is a post's hero, or else the dotted placeholder (src/lib/stipple.ts) in its area's
 * colour; pages that aren't posts get it in the accent. Light, like the site by default:
 * it keeps its edge against Discord's and X's dark backgrounds, where a dark card melts into the page.
 */

import { domains, type DomainId } from '@/data/domains';
import { site } from '@/data/site';

export interface Card {
  /** A short line next to the handle, such as the kind of post and its area. */
  eyebrow: string;
  title: string;
  /** One short line under the title, for cards that aren't posts. */
  subtitle?: string;
  /** The area a post belongs to: colours the eyebrow. */
  area?: DomainId;
  /** The post's hero picture on disk, and which part to keep when cropping (CSS object-position). */
  photo?: { path: string; position: string };
  /** The dotted placeholder to draw when there's no photo: its seed and colour. */
  stipple: { seed: string; color: string };
}

export const CARD = { width: 1200, height: 630 } as const;

/**
 * Where the picture goes; render.tsx crops or draws it to exactly this. Nearly square, so
 * screenshots of any shape keep their subject.
 */
export const PHOTO = { left: 520, top: 44, width: 636, height: 542 } as const;

// The light theme's tokens from global.css.
export const COLORS = { paper: '#fcfcfb', ink: '#131315', body: '#3c3c41', line: '#e4e4e2', lineStrong: '#c4c4c2', accent: '#6a45a8' };
const MONO = 'IBM Plex Mono';
const MARGIN = 64;
const PAGE = { width: CARD.width, height: CARD.height, display: 'flex', position: 'relative', background: COLORS.paper, fontFamily: 'Hanken Grotesk' } as const;

interface LayoutProps {
  card: Card;
  avatar: string;
  /** The cropped hero or the drawn placeholder, as a data URI. */
  photo: string;
}

/** The title in a narrow column, the picture to its right. */
export function CardLayout({ card, avatar, photo }: LayoutProps) {
  return (
    <div style={PAGE}>
      <Handle avatar={avatar} />
      <div style={{ position: 'absolute', left: MARGIN, top: 176, width: 410, display: 'flex', flexDirection: 'column' }}>
        <Heading card={card} titleStyle={titleSize(card.title)} />
        {card.subtitle && <span style={{ marginTop: 20, fontSize: 26, lineHeight: 1.35, color: COLORS.body }}>{card.subtitle}</span>}
      </div>
      <img
        src={photo}
        width={PHOTO.width}
        height={PHOTO.height}
        style={{ position: 'absolute', left: PHOTO.left, top: PHOTO.top, borderRadius: 16, border: `1px solid ${COLORS.line}` }}
      />
    </div>
  );
}

function Handle({ avatar }: { avatar: string }) {
  return (
    <div style={{ position: 'absolute', left: MARGIN, top: 60, display: 'flex', alignItems: 'center', fontSize: 26 }}>
      <img src={avatar} width={40} height={40} style={{ borderRadius: 20, border: `1px solid ${COLORS.lineStrong}` }} />
      <span style={{ marginLeft: 14, fontWeight: 600, color: COLORS.ink }}>{site.handle}</span>
    </div>
  );
}

/** What kind of page it is, in the area's colour, and the title. */
function Heading({ card, titleStyle }: { card: Card; titleStyle: Record<string, number> }) {
  const accent = card.area ? textTone(domains[card.area].color) : COLORS.accent;
  return (
    <>
      <span style={{ fontFamily: MONO, fontSize: 22, color: accent, whiteSpace: 'nowrap' }}>{card.eyebrow}</span>
      <span style={{ marginTop: 12, fontWeight: 600, color: COLORS.ink, ...titleStyle }}>{card.title}</span>
    </>
  );
}

/** An area's colour taken 30% towards near-black, so it reads as text on paper. */
function textTone(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return `rgb(${rgb.map((channel) => Math.round(channel + (24 - channel) * 0.3)).join(' ')})`;
}

/** Short titles (page names) get bigger type; post titles fit the column in a few lines. */
function titleSize(title: string) {
  const size = title.length <= 12 ? 64 : 44;
  return { fontSize: size, letterSpacing: -size * 0.03, lineHeight: 1.1 };
}
