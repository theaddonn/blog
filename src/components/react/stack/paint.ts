import { OPACITY_LEVELS, type Dot, type Palette } from '@/lib/strata';
import { drawnOffset, drawnOpacity, type SlabPose } from './pose';

/**
 * Dots that share a slab, tone and opacity. Thousands of dots are far
 * cheaper to fill as a few dozen paths than one by one.
 */
export interface DotBatch {
  layer: number;
  tone: Dot['tone'];
  opacityLevel: Dot['opacityLevel'];
  dots: Dot[];
}

/** Groups dots into batches, lower slabs first so the upper ones are painted over them. */
export function batchDots(dots: Dot[]): DotBatch[] {
  const batches = new Map<string, DotBatch>();
  for (const dot of dots) {
    const key = `${dot.layer}/${dot.tone}/${dot.opacityLevel}`;
    let batch = batches.get(key);
    if (!batch) {
      batch = { layer: dot.layer, tone: dot.tone, opacityLevel: dot.opacityLevel, dots: [] };
      batches.set(key, batch);
    }
    batch.dots.push(dot);
  }
  return [...batches.values()].sort(
    (a, b) => b.layer - a.layer || b.tone - a.tone || b.opacityLevel - a.opacityLevel,
  );
}

/** Paints the whole pile into a square `size` CSS pixels wide, one palette per slab. */
export function paintStack(
  ctx: CanvasRenderingContext2D,
  size: number,
  batches: DotBatch[],
  pose: SlabPose[],
  palettes: Palette[],
) {
  ctx.clearRect(0, 0, size, size);
  for (const batch of batches) {
    const slab = pose[batch.layer]!;
    if (slab.arrival <= 0) continue; // still waiting for its turn in the intro
    ctx.globalAlpha = OPACITY_LEVELS[batch.opacityLevel] * drawnOpacity(slab);
    ctx.fillStyle = palettes[batch.layer]![batch.tone];
    fillDots(ctx, batch.dots, size, drawnOffset(slab) * size);
  }
  ctx.globalAlpha = 1;
}

function fillDots(ctx: CanvasRenderingContext2D, dots: Dot[], size: number, shiftY: number) {
  ctx.beginPath();
  for (const dot of dots) {
    const x = dot.x * size;
    const y = dot.y * size + shiftY;
    const r = dot.r * size;
    // Without the moveTo, arc() would join each circle to the last one with a line.
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, Math.PI * 2);
  }
  ctx.fill();
}
