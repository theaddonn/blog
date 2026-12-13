/**
 * The home page's dotted stack as an SVG, for the share cards. Same dots, colours and "open" pose as
 * the canvas drawing, frozen: with an area given, its slab is pulled out and the others step back.
 */

import { CLOSED_OPACITY, placeFor } from '@/components/react/stack/pose';
import { batchDots } from '@/components/react/stack/paint';
import { domains, STACK_ORDER, type DomainId } from '@/data/domains';
import { generateStack, OPACITY_LEVELS, tones } from '@/lib/strata';

const cache = new Map<string, string>();

export function stackSvg(size: number, open?: DomainId): string {
  const key = `${size}/${open ?? ''}`;
  if (!cache.has(key)) cache.set(key, drawStack(size, open));
  return cache.get(key)!;
}

function drawStack(size: number, open?: DomainId): string {
  const openLayer = open ? STACK_ORDER.indexOf(open) : -1;
  // The light page's tones: cards are light (see CardLayout).
  const palettes = STACK_ORDER.map((id) => tones(domains[id].color, false));

  const paths = batchDots(generateStack(STACK_ORDER.length)).map((batch) => {
    const shiftY = placeFor(batch.layer, openLayer);
    const fade = openLayer < 0 || batch.layer === openLayer ? 1 : CLOSED_OPACITY;
    const d = batch.dots.map((dot) => circle(dot.x * size, (dot.y + shiftY) * size, dot.r * size)).join('');
    const fill = palettes[batch.layer]![batch.tone];
    return `<path fill="${fill}" fill-opacity="${OPACITY_LEVELS[batch.opacityLevel] * fade}" d="${d}"/>`;
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${paths.join('')}</svg>`;
}

/** A circle as two half arcs, so thousands of dots fit in one path. */
function circle(x: number, y: number, r: number): string {
  const n = (v: number) => v.toFixed(1);
  return `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0`;
}
