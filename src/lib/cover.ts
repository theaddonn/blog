/**
 * Covers: the home page's dotted stack, drawn as a picture for things that have no screenshot.
 *
 * A post's cover is a small pile of slabs all in its area's colour, one of them pulled out. How
 * many slabs, which one is out and the grain all come from the post's id, so every post gets its
 * own and keeps it. The site's own cover (for the home page and other pages' share cards) is the
 * whole pile, one slab per area, as on the home page.
 *
 * Covers are SVG with no background, so the page behind them shows through; `background` adds one
 * for share cards. Turned into images by src/pages/covers/[...cover].webp.ts and src/lib/og/render.tsx.
 */

import { batchDots } from '@/components/react/stack/paint';
import { CLOSED_OPACITY, placeFor } from '@/components/react/stack/pose';
import { domains, STACK_ORDER, type DomainId } from '@/data/domains';
import { generateStack, OPACITY_LEVELS, tones, type Palette } from '@/lib/strata';

export type CoverSubject = { post: string; area: DomainId } | 'site';

export interface CoverOptions {
  width: number;
  height: number;
  dark?: boolean;
  /** A solid colour behind the dots, for images that can't sit on the page (share cards). */
  background?: string;
}

/**
 * The shapes covers are built in, for both themes: a 16:9 thumbnail for lists, and a low banner
 * for the top of a post, where a full 16:9 would blow the dots up too far.
 */
export const COVER_SHAPES = {
  thumb: { ratio: 16 / 9, widths: [480] },
  banner: { ratio: 3, widths: [960, 1792] },
} as const;
export type CoverShape = keyof typeof COVER_SHAPES;
export type CoverTheme = 'light' | 'dark';
export const coverUrl = (post: string, theme: CoverTheme, shape: CoverShape, width: number) => `/covers/${post}/${theme}-${shape}-${width}.webp`;

/** How much of the frame the pile may fill, so it never touches the edges and survives square crops. */
const FILL = { width: 0.56, height: 0.66 };

export function coverSvg(subject: CoverSubject, { width, height, dark = false, background }: CoverOptions): string {
  const { slabs, open, seed, palettes } = design(subject, dark);
  const shifted = generateStack(slabs, seed).map((dot) => ({ ...dot, y: dot.y + placeFor(dot.layer, open) }));

  // Fit the pile's bounds into the middle of the frame.
  let [minX, maxX, minY, maxY] = [1, 0, 1, 0];
  for (const dot of shifted) {
    minX = Math.min(minX, dot.x - dot.r);
    maxX = Math.max(maxX, dot.x + dot.r);
    minY = Math.min(minY, dot.y - dot.r);
    maxY = Math.max(maxY, dot.y + dot.r);
  }
  const scale = Math.min((width * FILL.width) / (maxX - minX), (height * FILL.height) / (maxY - minY));
  const offsetX = (width - (maxX - minX) * scale) / 2 - minX * scale;
  const offsetY = (height - (maxY - minY) * scale) / 2 - minY * scale;

  const paths = batchDots(shifted).map((batch) => {
    const fade = open < 0 || batch.layer === open ? 1 : CLOSED_OPACITY;
    const d = batch.dots.map((dot) => circle(offsetX + dot.x * scale, offsetY + dot.y * scale, dot.r * scale)).join('');
    return `<path fill="${palettes[batch.layer]![batch.tone]}" fill-opacity="${OPACITY_LEVELS[batch.opacityLevel] * fade}" d="${d}"/>`;
  });

  const fill = background ? `<rect width="100%" height="100%" fill="${background}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${fill}${paths.join('')}</svg>`;
}

/** A light tint of the subject's colour, like `--accent-soft` on the site, for behind the dots. */
export function coverBackground(subject: CoverSubject): string {
  const paper = [252, 252, 251];
  if (subject === 'site') return '#f1f1ef';
  const color = parseInt(domains[subject.area].color.slice(1), 16);
  const rgb = [(color >> 16) & 255, (color >> 8) & 255, color & 255];
  return `rgb(${paper.map((channel, index) => Math.round(channel + (rgb[index]! - channel) * 0.1)).join(' ')})`;
}

function design(subject: CoverSubject, dark: boolean): { slabs: number; open: number; seed?: number; palettes: Palette[] } {
  if (subject === 'site') {
    return { slabs: STACK_ORDER.length, open: -1, palettes: STACK_ORDER.map((id) => tones(domains[id].color, dark)) };
  }
  const seed = hash(subject.post);
  const slabs = 2 + (seed % 4);
  const palette = tones(domains[subject.area].color, dark);
  return { slabs, open: (seed >>> 4) % slabs, seed, palettes: Array(slabs).fill(palette) };
}

function hash(text: string) {
  let value = 2166136261;
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return value >>> 0;
}

/** A circle as two half arcs, so thousands of dots fit in one path. */
function circle(x: number, y: number, r: number): string {
  const n = (v: number) => v.toFixed(1);
  return `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0`;
}
