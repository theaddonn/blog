/**
 * The dots the site is drawn with, opened up so a picture can give its own field: the same
 * hexagonal grid and dot sizes as the placeholder on the writing page (src/lib/stipple.ts), a dot
 * every 5 units and up to about 2 units in radius. The dots at the top of the home page and the
 * strips in its work list are made of these. Sizes are SVG units: for a bigger picture give a bigger frame, don't scale.
 */
import { SPECTRUM_ORDER, areaColor } from '@/data/domains';

export interface Dot {
  x: number;
  y: number;
  r: number;
}

export const STEP = 5;
export const MAX_R = 2.05;
/** Rows are this much of a step apart, so each dot has six neighbours at the same distance. */
export const ROW = STEP * 0.87;

/**
 * Dots on the grid inside a width × height frame. `size(x, y)` says how big the dot at a point is,
 * 0 to 1; anything at or under `cut` is left out. Only whole dots are kept, `margin` in from the
 * frame's edge, so the frame never cuts one in half.
 */
export function hexDots(width: number, height: number, size: (x: number, y: number) => number, { cut = 0.3, margin = 2 } = {}): Dot[] {
  const dots: Dot[] = [];
  for (let row = 0; row * ROW <= height + STEP; row++) {
    for (let col = -1; col * STEP <= width + STEP; col++) {
      const x = col * STEP + (row % 2 ? STEP / 2 : 0);
      const y = row * ROW;
      const s = Math.min(1, Math.max(0, size(x, y)));
      if (s <= cut) continue;
      const r = +(s * MAX_R).toFixed(2);
      if (x - r < margin || y - r < margin || x + r > width - margin || y + r > height - margin) continue;
      dots.push({ x, y, r });
    }
  }
  return dots;
}

/** The page a colour is drawn on. */
export type Tone = 'light' | 'dark';

/** The nine area colours from pale gold to indigo, as they are on each page. */
const SPECTRUM: Record<Tone, number[][]> = {
  light: SPECTRUM_ORDER.map((id) => rgb(areaColor(id, 'light'))),
  dark: SPECTRUM_ORDER.map((id) => rgb(areaColor(id, 'dark'))),
};

/** A colour along the area colours, 0 (pale gold) to 1 (indigo), blended between neighbours. */
export function spectrum(t: number, tone: Tone) {
  const colours = SPECTRUM[tone];
  const at = Math.min(1, Math.max(0, t)) * (colours.length - 1);
  const i = Math.min(colours.length - 2, Math.floor(at));
  const [a, b] = [colours[i]!, colours[i + 1]!];
  const mix = a.map((channel, k) => Math.round(channel + (b[k]! - channel) * (at - i)));
  return `#${mix.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

function rgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
