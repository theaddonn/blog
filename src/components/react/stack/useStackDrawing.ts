import { useCallback, useEffect, useMemo, useRef, type RefObject } from 'react';
import { generateStack, slabAt, tones } from '@/lib/strata';
import { useDarkTheme, useOnScreen } from './browser';
import { batchDots, paintStack } from './paint';
import { INTRO_MS, advancePose, restingPose, type SlabPose } from './pose';

/** Past 2x nobody can see the difference, and filling the dots gets slow. */
const MAX_PIXEL_RATIO = 2;
const SEEN_KEY = 'stack-seen';

interface Options {
  /** One colour per slab, top slab first. */
  layers: { color: string }[];
  open: number;
  reducedMotion: boolean;
}

/**
 * Draws the pile into the canvas and keeps it floating while it is on screen.
 * With reduced motion, or off screen, it only draws when something changes.
 *
 * Returns a function that says which slab is under a point on the page, or -1.
 */
export function useStackDrawing(canvasRef: RefObject<HTMLCanvasElement | null>, { layers, open, reducedMotion }: Options) {
  const onScreen = useOnScreen(canvasRef);
  const darkTheme = useDarkTheme();
  const palettes = useMemo(() => layers.map((layer) => tones(layer.color, darkTheme)), [layers, darkTheme]);

  // The frame loop reads these through refs so it never has to restart.
  const frameInputs = useRef({ open, reducedMotion, onScreen, palettes });
  const pose = useRef<SlabPose[]>([]);
  const requestFrame = useRef(() => {});

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const batches = batchDots(generateStack(layers.length));
    const introStart = introStartTime();
    pose.current = restingPose(layers.length);
    let size = 0;
    let frame = 0;

    const draw = (now: number) => {
      frame = 0;
      const { open, reducedMotion, onScreen, palettes } = frameInputs.current;
      advancePose(pose.current, { open, now, introStart, reducedMotion });
      paintStack(ctx, size, batches, pose.current, palettes);
      if (!reducedMotion && onScreen) requestFrame.current();
    };
    requestFrame.current = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    const resize = () => {
      size = fitCanvas(canvas, ctx);
      requestFrame.current();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    resize();

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      requestFrame.current = () => {};
    };
  }, [canvasRef, layers]);

  // Draw again whenever something in the picture changes. Without motion
  // nothing else would, and with motion this restarts the loop when the
  // drawing comes back on screen.
  useEffect(() => {
    frameInputs.current = { open, reducedMotion, onScreen, palettes };
    requestFrame.current();
  }, [open, reducedMotion, onScreen, palettes]);

  return useCallback(
    (clientX: number, clientY: number) => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return -1;
      const x = (clientX - rect.left) / rect.width;
      const y = (clientY - rect.top) / rect.height;
      return slabAt(x, y, layers.length, pose.current.map((slab) => slab.offset));
    },
    [canvasRef, layers.length],
  );
}

/** Matches the canvas's pixels to its size on screen, and returns that size in CSS pixels. */
function fitCanvas(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D): number {
  const size = canvas.getBoundingClientRect().width;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
  canvas.width = Math.round(size * pixelRatio);
  canvas.height = Math.round(size * pixelRatio);
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  return size;
}

/**
 * The pile assembles once per visit. Coming back to the page shows it
 * already built, by pretending the intro started long enough ago.
 */
function introStartTime(): number {
  const now = performance.now();
  return firstViewThisVisit() ? now : now - INTRO_MS;
}

function firstViewThisVisit(): boolean {
  try {
    const seen = sessionStorage.getItem(SEEN_KEY) === '1';
    sessionStorage.setItem(SEEN_KEY, '1');
    return !seen;
  } catch {
    // Storage can be blocked (private windows, strict settings). Then just play it.
    return true;
  }
}
