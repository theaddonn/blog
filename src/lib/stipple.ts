/**
 * A field of dots on a hexagonal grid: two crossing waves over a slope that thins out towards the
 * top right. Stands in for a picture where there isn't one: the writing index and post pages use it
 * through Stipple.astro (in the area's colour), the share cards through `stippleSvg`. `seed` picks
 * the waves, so the same post always gets the same pattern.
 *
 * Sizes are in SVG units; a dot is about 2 units across at most, 5 apart. Give a bigger frame for
 * bigger pictures so the dots stay small, rather than scaling a small one up.
 */

export interface Dot {
  x: number;
  y: number;
  r: number;
}

const STEP = 5;

export function stippleDots(seed: string, width = 160, height = 100): Dot[] {
  const h = hash(seed);
  const angle = ((h % 360) * Math.PI) / 180;
  const phase = ((h >> 9) % 628) / 100;
  const [ax, ay] = [Math.cos(angle) / 14, Math.sin(angle) / 14];

  const dots: Dot[] = [];
  for (let row = 0; row * STEP * 0.87 <= height + STEP; row++) {
    for (let col = -1; col * STEP <= width + STEP; col++) {
      const x = col * STEP + (row % 2 ? STEP / 2 : 0);
      const y = row * STEP * 0.87;
      const slope = 1 - (x / width) * 0.55 - (1 - y / height) * 0.45;
      const wave = Math.sin(x * ax + y * ay + phase) * 0.5 + Math.sin(x / 23 - y / 17 + phase * 2) * 0.25;
      const size = Math.min(1, Math.max(0, slope * 0.9 + wave * 0.45));
      if (size > 0.3) dots.push({ x, y, r: +(size * 2.05).toFixed(2) });
    }
  }
  return dots;
}

/** The stipple as a standalone SVG, in `color` on `background` (for share cards). */
export function stippleSvg(
  seed: string,
  { width, height, color, scale = 1, background = tint(color), opacity = 1 }: { width: number; height: number; color: string; scale?: number; background?: string; opacity?: number },
) {
  const [w, h] = [width / scale, height / scale];
  // Only whole dots, a little in from the edge, as on the site.
  const circles = stippleDots(seed, w, h)
    .filter(({ x, y, r }) => x - r >= 2 && y - r >= 2 && x + r <= w - 2 && y + r <= h - 2)
    .map((dot) => `<circle cx="${dot.x}" cy="${dot.y}" r="${dot.r}"/>`)
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="${background}"/><g fill="${color}" fill-opacity="${opacity}">${circles}</g></svg>`;
}

/** The colour mixed 12% into the paper, like `--accent-soft` on the site. */
export function tint(color: string) {
  const n = parseInt(color.slice(1), 16);
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const paper = [252, 252, 251];
  return `rgb(${paper.map((channel, i) => Math.round(channel + (rgb[i]! - channel) * 0.12)).join(' ')})`;
}

function hash(text: string) {
  let value = 2166136261;
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return value >>> 0;
}
