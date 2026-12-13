/**
 * The share card's layout, done by satori (flexbox only, inline styles). The stack drawing is added
 * afterwards by `render.tsx`, at the place `stackPlace` gives.
 *
 * Built for how cards are actually seen: about 400px wide in Discord, and on X with nothing but the
 * image (X shows no title, only the domain over the bottom left corner). So the title is on the
 * card, and little else; the description already shows as text wherever there's room for it.
 *
 * A post with a hero gets the title on the left and the picture on the right. Everything else gets
 * the title next to the stack drawing. Light, like the site by default: it keeps its edge against Discord's
 * and X's dark backgrounds, where a dark card melts into the page.
 */

import { domains, type DomainId } from '@/data/domains';
import { site } from '@/data/site';
import { tones } from '@/lib/strata';

export interface Card {
  /** A short line next to the handle, such as the kind of post and its area. */
  eyebrow: string;
  title: string;
  /** One short line under the title, for cards that aren't posts. */
  subtitle?: string;
  /** The area a post belongs to: colours the eyebrow and opens its slab in the drawing. */
  area?: DomainId;
  /** The post's hero picture on disk, and which part to keep when cropping (CSS object-position). */
  photo?: { path: string; position: string };
}

export const CARD = { width: 1200, height: 630 } as const;

/**
 * Where the photo goes on a photo card; render.tsx crops the picture to exactly this. Nearly square,
 * so screenshots of any shape keep their subject.
 */
export const PHOTO = { left: 520, top: 44, width: 636, height: 542 } as const;

/**
 * Where render.tsx puts the stack drawing (a square), on cards without a photo. A photo card has
 * none: the picture is the image, and X would cover a small stack in the corner with its domain label.
 */
export const STACK = { size: 430, left: 720, top: 96 } as const;

// The light theme's tokens from global.css.
const COLORS = { paper: '#fcfcfb', ink: '#131315', body: '#3c3c41', line: '#e4e4e2', lineStrong: '#c4c4c2', accent: '#6a45a8' };
const MONO = 'IBM Plex Mono';
const MARGIN = 64;
const PAGE = { width: CARD.width, height: CARD.height, display: 'flex', position: 'relative', background: COLORS.paper, fontFamily: 'Hanken Grotesk' } as const;

interface LayoutProps {
  card: Card;
  avatar: string;
  /** The cropped hero as a data URI, for photo cards. */
  photo?: string;
}

export function CardLayout({ card, avatar, photo }: LayoutProps) {
  return (
    <div style={PAGE}>
      <Handle avatar={avatar} />
      {photo ? <PhotoSide card={card} photo={photo} /> : <TextSide card={card} />}
    </div>
  );
}

/** The title in a narrow column, the picture to its right. */
function PhotoSide({ card, photo }: { card: Card; photo: string }) {
  return (
    <>
      <div style={{ position: 'absolute', left: MARGIN, top: 176, width: 410, display: 'flex', flexDirection: 'column' }}>
        <Heading card={card} titleStyle={{ fontSize: 44, letterSpacing: -1.3, lineHeight: 1.1 }} />
      </div>
      <img
        src={photo}
        width={PHOTO.width}
        height={PHOTO.height}
        style={{ position: 'absolute', left: PHOTO.left, top: PHOTO.top, borderRadius: 16, border: `1px solid ${COLORS.line}` }}
      />
    </>
  );
}

/** The title, big, centred down the left half; the stack takes the right. */
function TextSide({ card }: { card: Card }) {
  return (
    <div style={{ position: 'absolute', left: MARGIN, top: 120, bottom: 40, width: 620, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <Heading card={card} titleStyle={{ ...titleSize(card.title), lineHeight: 1.05 }} />
      {card.subtitle && <span style={{ marginTop: 22, fontSize: 30, color: COLORS.body }}>{card.subtitle}</span>}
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
  // The area colour's dark tone, so it reads as text on paper.
  const accent = card.area ? tones(domains[card.area].color, false)[2] : COLORS.accent;
  return (
    <>
      <span style={{ fontFamily: MONO, fontSize: 22, color: accent, whiteSpace: 'nowrap' }}>{card.eyebrow}</span>
      <span style={{ marginTop: 12, fontWeight: 600, color: COLORS.ink, ...titleStyle }}>{card.title}</span>
    </>
  );
}

/** Short titles get big type; long ones still fit in three lines. */
function titleSize(title: string) {
  const size = title.length <= 12 ? 104 : title.length <= 36 ? 64 : 54;
  return { fontSize: size, letterSpacing: -size * 0.03 };
}
