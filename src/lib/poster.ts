/**
 * The dots at the top of the home page. It is the placeholder from the writing page (two crossing
 * waves over a slope, on the same grid; see src/lib/halftone.ts) turned so that it is full in the
 * top left corner and thins out in bands towards the bottom right, and coloured along that same
 * line: pale gold in the full corner, through orange, red and pink, to indigo where it runs out.
 * Around the name, in the bottom left, it falls to nothing.
 *
 * The dots sit straight on the page, with no ground of their own, and run from one edge of the
 * text column to the other.
 *
 * The still picture (drawn on the server by Poster.astro) and every frame of the canvas
 * (src/components/home/poster-dots.ts) come from these same functions, so the canvas takes over without a jump.
 *
 * Everything is in the grid's units: a dot every 5, up to about 2 in radius.
 */
import { MAX_R, ROW, STEP, spectrum, type Tone } from '@/lib/halftone';

/**
 * Where the type is: a block for the name and one for the line under it, each running from the
 * frame's bottom left corner to its own top right corner. Together they step down to the right.
 */
export type Calm = { right: number; top: number }[];

export interface Frame {
  /** How many dots across (in the longer rows; the rows between have one fewer) and how many rows. */
  across: number;
  rows: number;
  /** The size of exactly that many dots: the picture has no margin of its own. */
  width: number;
  height: number;
  /** Where in their run the bands and the crossing wave start, so each shape has a good picture. */
  phase: { band: number; cross: number };
  /** Where the type is when nothing has been measured yet (the server's picture). */
  calm: Calm;
}

/** An odd number of rows, so the first and the last are both long ones and the corners are full. */
function frame(across: number, rows: number, phase: Frame['phase'], calm: Calm): Frame {
  return { across, rows, width: (across - 1) * STEP + 2 * MAX_R, height: (rows - 1) * ROW + 2 * MAX_R, phase, calm };
}

/** Wide screens. The type is as on a 1536px screen. */
export const WIDE = frame(44, 19, { band: 0.1, cross: 2 }, [{ right: 56.4, top: 46.7 }, { right: 65.7, top: 77.8 }]);
/** Between the two, where the wide shape would be a thin strip and the tall one a whole screen. The type is as on a 480px window. */
export const MID = frame(32, 21, { band: -0.18, cross: 2 }, [{ right: 56.3, top: 40.9 }, { right: 71.2, top: 73.8 }]);
/** Phones, with slightly bigger dots for their size. The type is as on a 360px phone. */
export const TALL = frame(20, 29, { band: -0.53, cross: 2.05 }, [{ right: 51.6, top: 81.1 }, { right: 61.1, top: 111.1 }]);

export const FRAMES = { wide: WIDE, mid: MID, tall: TALL } as const;

/**
 * The pictures the server draws: one for each shape, and two for the wide one (Poster.astro shows
 * the right one with media queries). The line under the name is set in rem while the picture
 * scales with the window, so in the picture's units the type is biggest at the narrow end of a
 * shape's range. Each picture keeps clear of the type as it is there, and the canvas grows the few
 * dots that fit back in; the last one is exact from the width the page stops growing at.
 */
export const STILLS = [
  { shape: 'tall', frame: TALL, calm: TALL.calm },
  { shape: 'mid', frame: MID, calm: MID.calm },
  { shape: 'wide-narrow', frame: WIDE, calm: [{ right: 55.9, top: 42.7 }, { right: 112.5, top: 74.6 }] as Calm },
  { shape: 'wide', frame: WIDE, calm: WIDE.calm },
] as const;

/** The frame whose shape is closest to a width × height box. */
export function frameFor(width: number, height: number): Frame {
  const shape = Math.log(width / height);
  const off = (candidate: Frame) => Math.abs(Math.log(candidate.width / candidate.height) - shape);
  return Object.values(FRAMES).reduce((best, candidate) => (off(candidate) < off(best) ? candidate : best));
}

/** Anything at or under this size is left out, like the placeholder's dots. */
export const CUT = 0.3;

/** A place a dot can be. */
export interface Spot {
  x: number;
  y: number;
  /** How far along the picture it is, 0 in the gold corner to 1 in the indigo one. */
  along: number;
  /** Which step of the colour run it is in, from 0 in the gold corner. The steps are bands across the picture. */
  step: number;
  /** Its colour on the light page and on the dark one. */
  color: Record<Tone, string>;
}

// The line the picture runs along: down and to the right. The bands lie across it.
const ANGLE = (50 * Math.PI) / 180;
const [UX, UY] = [Math.cos(ANGLE), Math.sin(ANGLE)];
/** A band and the gap after it, measured along that line. */
const BAND = 56;
/** How much of its size the field has lost by the far corner. */
const THIN = 0.52;
/** The colours run a little faster than the frame, so the last bands are indigo and not only the last dot. */
const HUES = 1.1;
/** The colours come in fine steps rather than one per dot, so the server's picture can draw each step as a group. */
const SHADES = 40;

/** Every place a dot can be in a frame, each with its colours along the area colours. */
export function lattice({ across, rows }: Frame): Spot[] {
  const spots: { x: number; y: number }[] = [];
  for (let row = 0; row < rows; row++) {
    const short = row % 2;
    for (let col = 0; col < across - short; col++) {
      spots.push({ x: +(col * STEP + (short ? STEP / 2 : 0) + MAX_R).toFixed(2), y: +(row * ROW + MAX_R).toFixed(2) });
    }
  }
  const reach = spots.map((spot) => spot.x * UX + spot.y * UY);
  const [first, last] = [Math.min(...reach), Math.max(...reach)];
  return spots.map((spot, i) => {
    const along = (reach[i]! - first) / (last - first);
    const step = Math.round(along * HUES * SHADES);
    return { ...spot, along, step, color: { light: spectrum(step / SHADES, 'light'), dark: spectrum(step / SHADES, 'dark') } };
  });
}

/**
 * How big the dot at a spot would be without the name in the way: the slope, with the bands and the
 * placeholder's crossing wave rippling it. `tide` slides the bands and `drift` the crossing wave;
 * both are 0 in the still picture.
 */
export function swell({ phase }: Frame, spot: Spot, tide = 0, drift = 0) {
  const slope = 1 - spot.along * THIN;
  const band = Math.sin(((spot.x * UX + spot.y * UY) / BAND) * 2 * Math.PI + phase.band - tide);
  const cross = Math.sin(spot.x / 23 - spot.y / 17 + phase.cross + drift);
  return slope * 0.84 + band * 0.33 + cross * 0.11;
}

/** How far a spot is from the type, in units: 0 on it. */
export function shoreOf(calm: Calm, spot: { x: number; y: number }) {
  return Math.min(...calm.map((block) => Math.hypot(Math.max(0, spot.x - block.right), Math.max(0, block.top - spot.y))));
}

/**
 * The size of a dot whose field is `field`, that far from the type. Nothing on the type or close
 * around it; from there the field comes up slowly, like the slope it thins out on at its far end,
 * so its bands reach towards the name as fingers and the edge is the pattern's own, not an outline.
 */
export function ebb(field: number, shore: number) {
  const out = Math.min(1, Math.max(0, (shore - NEAR) / (FAR - NEAR)));
  return (field - DIP * (1 - out)) * smooth((shore - NEAR) / 4);
}
const NEAR = 5;
const FAR = 32;
const DIP = 0.8;

const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

/** The still picture: the dots to draw for a frame, with their radius. */
export function stillDots(shape: Frame, calm: Calm = shape.calm) {
  return lattice(shape).flatMap((spot) => {
    const size = Math.min(1, ebb(swell(shape, spot), shoreOf(calm, spot)));
    return size > CUT ? [{ ...spot, r: +(size * MAX_R).toFixed(2) }] : [];
  });
}
