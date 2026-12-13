/**
 * Repeatable randomness. The same seed always gives the same numbers, so the
 * drawing looks the same on every visit and on the server.
 */

/** A seeded random number generator (mulberry32), returning numbers in [0, 1). */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** A random number in [0, 1) for each whole-number grid point. */
function hashPoint(x: number, y: number, seed: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
}

/** Smooth step from 0 to 1, so the noise has no visible creases at grid lines. */
const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * Value noise in [0, 1): random values on a grid, blended smoothly in between.
 * Nearby points get similar values, which gives soft patches rather than static.
 */
export function valueNoise(x: number, y: number, seed: number): number {
  const left = Math.floor(x);
  const top = Math.floor(y);
  const u = smooth(x - left);
  const v = smooth(y - top);
  const a = hashPoint(left, top, seed);
  const b = hashPoint(left + 1, top, seed);
  const c = hashPoint(left, top + 1, seed);
  const d = hashPoint(left + 1, top + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
