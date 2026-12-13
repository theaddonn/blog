/**
 * A stack of slabs drawn in dots: one slab per area of work, seen from above
 * and to the side. The top slab shows its diamond-shaped face; the ones under
 * it show only their two front edges, with clear space between, the way a
 * "layers" icon is drawn. Each face gets its own share of dots and its own
 * tone, which is what makes the slabs read as solid.
 *
 * Everything is in a unit square; the drawing code scales it to the canvas.
 */

import { seededRandom, valueNoise } from './random';

/** Index into a `Palette`: 0 light, 1 mid, 2 dark. */
export type Tone = 0 | 1 | 2;
/** Index into `OPACITY_LEVELS`. */
export type OpacityLevel = 0 | 1 | 2;

export interface Dot {
  x: number;
  y: number;
  /** Radius, as a fraction of the canvas size. */
  r: number;
  /** Which slab the dot belongs to; 0 is the top one. */
  layer: number;
  tone: Tone;
  opacityLevel: OpacityLevel;
}

/** Three opacities are enough to look uneven while keeping the number of canvas paths small. */
export const OPACITY_LEVELS = [0.7, 0.88, 1] as const;

/** The shapes of one slab. */
const GEO = {
  centerX: 0.5,
  /** Half the width of the top face, from its centre to a side corner. */
  halfWidth: 0.405,
  /** Half the height of the top face, from its centre to the front corner. */
  halfHeight: 0.166,
  /** How far the front edges hang below the top face. */
  thickness: 0.042,
  /** Clear space between a slab's edges and the slab below. */
  gap: 0.021,
  /**
   * Centre of the top slab's top face. With nine slabs this leaves a margin
   * above and below even when the pile is open and floating.
   */
  top: 0.242,
};

const SLAB_PITCH = GEO.thickness + GEO.gap;
const slabCenterY = (layer: number) => GEO.top + layer * SLAB_PITCH;

type Face = 'top' | 'left' | 'right';

/** Which face of a slab centred at (GEO.centerX, centerY) the point lies on, if any. */
function faceAt(x: number, y: number, centerY: number): Face | null {
  const dx = x - GEO.centerX;
  const across = Math.abs(dx) / GEO.halfWidth; // 0 at the middle, 1 at a side corner
  if (across > 1) return null;
  if (across + Math.abs(y - centerY) / GEO.halfHeight <= 1) return 'top';
  // The front edges hang below the two lower sides of the diamond.
  const edgeTop = centerY + GEO.halfHeight * (1 - across);
  if (y >= edgeTop && y <= edgeTop + GEO.thickness) return dx < 0 ? 'left' : 'right';
  return null;
}

/**
 * The slab drawn at a point, or -1. `offsets` is how far each slab is moved
 * down from its resting place. Upper slabs are drawn over lower ones, so the
 * first match from the top is the one you see.
 */
export function slabAt(x: number, y: number, slabCount: number, offsets: ArrayLike<number>): number {
  for (let layer = 0; layer < slabCount; layer++) {
    const face = faceAt(x, y - (offsets[layer] ?? 0), slabCenterY(layer));
    // Only the top slab has a visible top face; the others are covered there.
    if (face && (layer === 0 || face !== 'top')) return layer;
  }
  return -1;
}

/** Any fixed seed would do; this one spells LUCY. */
const SEED = 0x4c554359;
/** Candidate dots per unit area, before the light thins them out. */
const DENSITY = 22000;
/** How much light each face catches, as the share of candidate dots it keeps. */
const LIGHT: Record<Face, number> = { top: 0.92, left: 1, right: 0.86 };
/** Each face has its own tone, and its brightest patches of grain take the next lighter one. */
const FACE_TONE: Record<Face, { tone: Tone; lighterAbove: number }> = {
  top: { tone: 1, lighterAbove: 0.5 },
  left: { tone: 1, lighterAbove: 0.72 },
  right: { tone: 2, lighterAbove: 0.62 },
};
/** Chance that a dot is a step fainter; the shaded right edge is the most see-through. */
const FAINTER_CHANCE: Record<Face, number> = { top: 0.2, left: 0.2, right: 0.5 };
/** Chance that a dot takes the tone next to its face's, so flat areas don't look printed. */
const STRAY_TONE_CHANCE = 0.12;
/** A nudge after the face test, so the borders between faces come out soft instead of cut. */
const JITTER = 0.0035;
const MIN_RADIUS = 0.0029;
const RADIUS_RANGE = 0.0044;
/** Loose dots off the edges of each slab, so the outline is not ruler-straight. */
const LOOSE_DOTS_PER_SLAB = 16;

/**
 * All dots of a pile of `slabCount` slabs, top slab first. The same count and
 * seed always give the same dots; the home page uses the default seed.
 *
 * Don't reorder the rand() calls in here: every dot after the change would
 * move, which redraws the whole picture.
 */
export function generateStack(slabCount: number, seed = SEED): Dot[] {
  const rand = seededRandom(seed);
  const dots: Dot[] = [];
  for (let layer = 0; layer < slabCount; layer++) {
    dots.push(...faceDots(layer, rand, seed), ...looseDots(layer, rand));
  }
  return dots;
}

/** Dots scattered over the visible faces of one slab, thinned out where the light is low. */
function faceDots(layer: number, rand: () => number, seed: number): Dot[] {
  const centerY = slabCenterY(layer);
  const boxHeight = 2 * GEO.halfHeight + GEO.thickness;
  const candidates = DENSITY * (2 * GEO.halfWidth * boxHeight);
  const dots: Dot[] = [];

  for (let n = 0; n < candidates; n++) {
    const x = GEO.centerX + (rand() * 2 - 1) * GEO.halfWidth;
    const y = centerY - GEO.halfHeight + rand() * boxHeight;
    const face = faceAt(x, y, centerY);
    // Only the top slab shows its top; the rest are drawn as front edges.
    if (!face || (face === 'top' && layer > 0)) continue;

    // Grainier patches keep a few more dots, so the surface looks mottled.
    const grain = grainAt(x, y, layer, seed);
    if (rand() > LIGHT[face] * (0.8 + grain * 0.36)) continue;

    const tone = toneFor(face, grain, rand);
    dots.push({
      x: x + (rand() - 0.5) * JITTER,
      y: y + (rand() - 0.5) * JITTER,
      // Mostly small dots with the odd bigger one; edges a touch finer than the top.
      r: (MIN_RADIUS + Math.pow(rand(), 1.7) * RADIUS_RANGE) * (face === 'top' ? 1 : 0.9),
      layer,
      tone,
      opacityLevel: rand() < FAINTER_CHANCE[face] ? 1 : 2,
    });
  }
  return dots;
}

/**
 * Soft patches plus a finer speckle, in [0, 1). Each slab is shifted along
 * the noise so no two slabs share a pattern.
 */
function grainAt(x: number, y: number, layer: number, seed: number): number {
  return valueNoise(x * 13 + layer * 7, y * 13, seed) * 0.65 + valueNoise(x * 41, y * 41, seed + 3) * 0.35;
}

function toneFor(face: Face, grain: number, rand: () => number): Tone {
  const { tone, lighterAbove } = FACE_TONE[face];
  const shaded = grain > lighterAbove ? tone - 1 : tone;
  if (rand() >= STRAY_TONE_CHANCE) return shaded as Tone;
  const stray = shaded + (rand() < 0.5 ? -1 : 1);
  return Math.min(2, Math.max(0, stray)) as Tone;
}

/** A few faint dots just outside the two front edges of one slab. */
function looseDots(layer: number, rand: () => number): Dot[] {
  const centerY = slabCenterY(layer);
  const dots: Dot[] = [];

  for (let n = 0; n < LOOSE_DOTS_PER_SLAB; n++) {
    const side = rand() < 0.5 ? -1 : 1;
    const along = rand(); // 0 at the side corner, 1 at the front corner
    dots.push({
      // Pushed 0.006 to 0.028 outwards from the edge.
      x: GEO.centerX + side * GEO.halfWidth * (1 - along) + side * (0.006 + rand() * 0.022),
      // Anywhere down the edge's thickness, nudged a little more down than up.
      y: centerY + GEO.halfHeight * along + GEO.thickness * rand() + (rand() - 0.3) * 0.012,
      r: 0.0018 + rand() * 0.0028,
      layer,
      // The same tone as the edge it sits next to.
      tone: side < 0 ? 1 : 2,
      opacityLevel: rand() < 0.6 ? 0 : 1,
    });
  }
  return dots;
}

/** CSS colours for the three tones of one slab. */
export type Palette = readonly [light: string, mid: string, dark: string];

/**
 * Light, mid and dark tones of a colour. On a light page the light tone stays
 * close to the colour itself so pale layers do not wash out; on a dark page it
 * can go further towards white. Shadows head for a near-black rather than
 * black, so they keep a little colour.
 */
export function tones(hex: string, darkPage: boolean): Palette {
  const rgb = parseHex(hex);
  const toward = (grey: number, amount: number) => toCss(rgb.map((c) => c + (grey - c) * amount));
  return darkPage
    ? [toward(255, 0.3), toCss(rgb), toward(16, 0.22)]
    : [toward(255, 0.1), toward(24, 0.08), toward(24, 0.3)];
}

function parseHex(hex: string): number[] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const toCss = (rgb: number[]) => `rgb(${rgb.map(Math.round).join(' ')})`;
