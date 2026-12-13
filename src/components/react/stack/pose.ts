/**
 * Where each slab of the drawing is, and how strongly it shows, frame by
 * frame. The open area pulls apart from the pile, the whole pile floats a
 * little, and on the first visit the slabs pile up from the bottom.
 *
 * Offsets are fractions of the drawing's height; positive is down.
 */

/** How far the slabs above the open one move up. */
const OPEN_ABOVE = 0.058;
/** How far the ones below it settle down. */
const OPEN_BELOW = 0.008;
/** The open slab rises part of the way too, so it sits in the gap it opened. */
const OPEN_SLAB_RISE = 0.38;
/** Closed slabs fade back a little so the open one stands out. */
export const CLOSED_OPACITY = 0.74;
/** Share of the remaining distance covered each frame: moves start quick and settle softly. */
const EASE_PER_FRAME = 0.14;

/** A slow wave runs up the pile so it never sits completely still. */
const FLOAT_HEIGHT = 0.0035;
const FLOAT_SPEED = 1.1; // radians per second
const FLOAT_LAG = 0.55; // radians per slab; this is what makes the wave travel upwards

export const INTRO_MS = 1500;
/** Slabs start dropping in one after another, bottom first, over this share of the intro... */
const INTRO_STAGGER = 0.62;
/** ...and each takes this share to land, so the top one lands just as the intro ends. */
const INTRO_LANDING = 0.38;
/** How far above its place a slab starts its drop. */
const INTRO_DROP = 0.09;

export interface SlabPose {
  /** Eased offset towards the slab's open or closed place, without the float. */
  settled: number;
  /** Where the slab is now, float included. Hit testing uses this. */
  offset: number;
  opacity: number;
  /** How far through the intro the slab is: 0 not started, 1 landed. */
  arrival: number;
}

export const restingPose = (slabCount: number): SlabPose[] =>
  Array.from({ length: slabCount }, () => ({ settled: 0, offset: 0, opacity: 1, arrival: 0 }));

interface Moment {
  open: number;
  now: number;
  introStart: number;
  reducedMotion: boolean;
}

/** Moves every slab one frame closer to where it should be. With reduced motion it jumps straight there. */
export function advancePose(pose: SlabPose[], { open, now, introStart, reducedMotion }: Moment) {
  const ease = reducedMotion ? 1 : EASE_PER_FRAME;
  const intro = reducedMotion ? 1 : Math.min(1, (now - introStart) / INTRO_MS);

  pose.forEach((slab, layer) => {
    slab.settled += (placeFor(layer, open) - slab.settled) * ease;
    slab.opacity += ((layer === open ? 1 : CLOSED_OPACITY) - slab.opacity) * ease;
    slab.offset = slab.settled + (reducedMotion ? 0 : floatAt(now / 1000, layer));
    slab.arrival = arrivalAt(intro, layer, pose.length);
  });
}

/** Vertical offset to draw a slab at, including its drop during the intro. */
export const drawnOffset = (slab: SlabPose) => slab.offset - (1 - slab.arrival) * INTRO_DROP;

/** Opacity to draw a slab with; it fades in as it drops. */
export const drawnOpacity = (slab: SlabPose) => slab.opacity * slab.arrival;

/** Where a slab rests when `open` is the open slab (-1 for none). Also used for the share cards. */
export function placeFor(layer: number, open: number): number {
  if (open < 0) return 0;
  if (layer < open) return -OPEN_ABOVE;
  if (layer > open) return OPEN_BELOW;
  return -OPEN_ABOVE * OPEN_SLAB_RISE;
}

const floatAt = (seconds: number, layer: number) => Math.sin(seconds * FLOAT_SPEED - layer * FLOAT_LAG) * FLOAT_HEIGHT;

function arrivalAt(intro: number, layer: number, slabCount: number): number {
  const slabsBelow = slabCount - 1 - layer;
  const begin = (slabsBelow / slabCount) * INTRO_STAGGER;
  const progress = Math.min(1, Math.max(0, (intro - begin) / INTRO_LANDING));
  return easeOutCubic(progress);
}

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
