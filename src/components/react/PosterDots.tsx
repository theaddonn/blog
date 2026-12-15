import { useEffect, useRef } from 'react';
import { MAX_R, type Tone } from '@/lib/halftone';
import { CUT, ebb, frameFor, lattice, shoreOf, swell, type Calm, type Frame, type Spot } from '@/lib/poster';

/** Past 2x nobody can see the difference. */
const MAX_PIXEL_RATIO = 2;

/**
 * The tide: how far the bands slide each way (in radians of a band) and how long a swing takes. It
 * follows the world's clock, not how long the page has been open: every window shows the same
 * picture at the same moment, and loading the page again doesn't start it over.
 */
const TIDE = { reach: 1.1, seconds: 62 };
const DRIFT = { reach: 0.7, seconds: 91 };
/** Where the clock has the tide and the crossing wave right now. */
const tideNow = () => TIDE.reach * Math.sin((Date.now() / 1000 / TIDE.seconds) * 2 * Math.PI);
const driftNow = () => DRIFT.reach * Math.sin((Date.now() / 1000 / DRIFT.seconds) * 2 * Math.PI);

/** The pointer: how far its pull reaches (in dot units) and how much a dot under it grows. */
const PULL = { spread: 10, grow: 0.3, lift: 0.14, over: 0.16 };

/**
 * Seconds for a dot to grow in or shrink away: quickly under the pointer, slowly when the tide
 * brings or takes it, so the edge of a band swells and ebbs instead of twinkling.
 */
const APPEAR = { pulled: 0.35, tide: 1.2 };
/** Seconds for the pull to settle, and for the dots to follow the type when it moves. */
const SETTLE = { pull: 0.22, type: 0.45 };
/**
 * Seconds for the dots to catch up with the clock: after the page opens, from the server's still
 * picture, and after the page has been away.
 */
const CATCH_UP = 1.5;
/** The tide alone moves too slowly to need every frame: seconds between frames while nothing else is going on. */
const IDLE_FRAME = 1 / 15;
/** How long after the pointer last moved the picture keeps drawing every frame. */
const LIVELY_MS = 400;

/** What a frame leaves still to do: nothing, only the tide, or something that needs every frame. */
type Pace = 'rest' | 'tide' | 'lively';

/**
 * The dots at the top of the home page, alive: the bands slide slowly back and forth like a tide,
 * and dots near the pointer swell a little. It draws over the server's still picture (in
 * Poster.astro), starts from exactly that picture and eases to where the clock has the tide, in
 * the colours of the page's theme. With reduced motion, and on a touch screen, it stays the still
 * picture: a finger on it is usually the start of a scroll.
 *
 * When the still picture is coming in (the first time the page is opened in a visit), it waits
 * until that is done.
 *
 * Expects to sit inside the picture's box (`[data-poster]`), which also holds the type (`[data-poster-ink]`).
 */
export default function PosterDots() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const panel = canvas?.closest<HTMLElement>('[data-poster]');
    const ctx = canvas?.getContext('2d');
    if (!canvas || !panel || !ctx) return;
    // The name and the parts of the line under it: their boxes, not their block's, which is as wide
    // as the picture once the line wraps.
    const type = [...panel.querySelectorAll<HTMLElement>('[data-poster-ink]')];

    const stillQuery = matchMedia('(prefers-reduced-motion: reduce)');
    const hoverQuery = matchMedia('(hover: hover) and (pointer: fine)');

    let frame: Frame | undefined;
    let spots: Spot[] = [];
    let shore = new Float32Array(0); // per dot: how far it is from the type
    let shoreNow = new Float32Array(0); // per dot: the distance it is drawn at, easing towards `shore`
    let shown = new Float32Array(0); // per dot: how far it has grown in, 0 to 1
    let scale = 1;
    let tide = 0; // the tide and the crossing wave as drawn: 0 in the still picture
    let drift = 0;
    let onScreen = true;
    let live = false; // whether the canvas has taken over from the server's picture
    let measured = ''; // where the type was when it was last measured
    const pointer = { x: 0, y: 0, on: false, pull: 0, moved: 0 };
    const root = document.documentElement;
    const toneNow = (): Tone => (root.dataset.theme === 'dark' ? 'dark' : 'light');
    let tone = toneNow();

    let request = 0;
    let timer = 0;
    let before = 0;

    /** How much of the pointer's pull reaches a dot, 0 to 1. */
    const nearAt = (i: number) => {
      if (pointer.pull <= 0.002) return 0;
      const spot = spots[i]!;
      return pointer.pull * Math.exp(-((spot.x - pointer.x) ** 2 + (spot.y - pointer.y) ** 2) / (2 * PULL.spread ** 2));
    };
    const sizeAt = (i: number, tide: number, drift: number, near: number) => {
      const size = swell(frame!, spots[i]!, tide, drift) * (1 + PULL.grow * near) + PULL.lift * near;
      return Math.min(1 + PULL.over * near, ebb(size, shoreNow[i]!));
    };

    /** Draws a frame `elapsed` seconds after the last, and says what is still going on. */
    const paint = (elapsed: number): Pace => {
      const still = stillQuery.matches;
      const tidal = !still && hoverQuery.matches;
      // The dots ease to where the clock has the tide, instead of jumping there; without a tide,
      // back to the still picture.
      const catchUp = elapsed ? 1 - Math.exp(-elapsed / CATCH_UP) : 0;
      tide += ((tidal ? tideNow() : 0) - tide) * catchUp;
      drift += ((tidal ? driftNow() : 0) - drift) * catchUp;

      const wanted = pointer.on && !still ? 1 : 0;
      pointer.pull += (wanted - pointer.pull) * (elapsed ? 1 - Math.exp(-elapsed / SETTLE.pull) : 0);
      if (Math.abs(wanted - pointer.pull) < 0.002) pointer.pull = wanted;

      let lively = pointer.pull !== wanted;
      let easing = false;
      // The dots follow the type when it moves (the window was resized, the font arrived).
      const ease = still ? 1 : elapsed ? 1 - Math.exp(-elapsed / SETTLE.type) : 0;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < spots.length; i++) {
        const off = shore[i]! - shoreNow[i]!;
        if (off) {
          shoreNow[i] = Math.abs(off) < 0.05 ? shore[i]! : shoreNow[i]! + off * ease;
          lively = true;
        }
        const near = nearAt(i);
        const size = sizeAt(i, tide, drift, near);
        const there = size > CUT ? 1 : 0;
        let part = shown[i]!;
        if (part !== there) {
          // With reduced motion a dot is simply there or not.
          const step = still ? 1 : elapsed / (near > 0.05 ? APPEAR.pulled : APPEAR.tide);
          part = there ? Math.min(1, part + step) : Math.max(0, part - step);
          if (part !== there) easing = true;
          if (near > 0.05) lively = true;
          shown[i] = part;
        }
        if (part <= 0) continue;
        const spot = spots[i]!;
        // A dot coming or going grows from nothing, or shrinks to it, as a solid dot: never a faint
        // one. Quickest while it is smallest, so it is a speck for as short a time as possible.
        const grown = 1 - (1 - part) ** 3;
        ctx.fillStyle = spot.color[tone];
        ctx.beginPath();
        ctx.arc(spot.x * scale, spot.y * scale, Math.max(size, CUT) * MAX_R * grown * scale, 0, 2 * Math.PI);
        ctx.fill();
      }
      if (lively || performance.now() - pointer.moved < LIVELY_MS) return 'lively';
      // Without a tide the dots still have to get back to the still picture.
      const settling = Math.abs(tide) > 0.001 || Math.abs(drift) > 0.001;
      return tidal || easing || settling ? 'tide' : 'rest';
    };

    const tick = (now: number) => {
      request = 0;
      const elapsed = before ? Math.min(0.1, (now - before) / 1000) : 0;
      before = now;
      const left = paint(elapsed);
      if (left === 'rest' || !onScreen) {
        before = 0;
        return;
      }
      // The tide alone is drawn a few times a second, and doesn't ask for the frames between.
      if (left === 'lively') request = requestAnimationFrame(tick);
      else timer = window.setTimeout(wake, IDLE_FRAME * 1000 - 8);
    };
    const wake = () => {
      window.clearTimeout(timer);
      timer = 0;
      if (!request) request = requestAnimationFrame(tick);
    };

    /** Matches the canvas to its box, and the calm area to where the type really is. */
    const fit = () => {
      const box = panel.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const next = frameFor(box.width, box.height);
      const reshaped = next !== frame;
      if (reshaped) {
        frame = next;
        spots = lattice(frame);
      }
      // The box has the frame's shape, so one scale fits both ways.
      scale = box.width / next.width;

      const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
      canvas.width = Math.round(box.width * pixelRatio);
      canvas.height = Math.round(box.height * pixelRatio);
      ctx.setTransform(canvas.width / box.width, 0, 0, canvas.height / box.height, 0, 0);

      const calm = type.length
        ? type.map((ink) => {
            const at = ink.getBoundingClientRect();
            return { right: (at.right - box.left) / scale, top: (at.top - box.top) / scale };
          })
        : next.calm;
      // With reduced motion the dots only change when the type has really moved.
      const key = calm.map((block) => `${block.right.toFixed(0)},${block.top.toFixed(0)}`).join(' ');
      const moved = key !== measured;
      measured = key;
      if (reshaped || moved || !stillQuery.matches) shore = Float32Array.from(spots, (spot) => shoreOf(calm, spot));
      // A new shape starts with every dot where it belongs. The first time, that is where the
      // server's picture has them (it keeps a little further from the type than it need), and the
      // dots then ease to where the type really is; with reduced motion they stay as the picture
      // has them. After that only the type has moved, and the dots ease to it.
      if (reshaped) {
        const drawn = live ? undefined : [...panel.querySelectorAll<SVGElement>('.poster-still')].find((still) => getComputedStyle(still).display !== 'none');
        const assumed = drawn?.dataset.calm ? (JSON.parse(drawn.dataset.calm) as Calm) : calm;
        shoreNow = Float32Array.from(spots, (spot) => shoreOf(assumed, spot));
        if (stillQuery.matches) shore = shoreNow.slice();
        shown = Float32Array.from(spots, (_, i) => (sizeAt(i, tide, drift, 0) > CUT ? 1 : 0));
      }
      live = true;

      paint(0);
      panel.setAttribute('data-live', '');
      wake();
    };

    const follow = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const box = panel.getBoundingClientRect();
      pointer.x = (event.clientX - box.left) / scale;
      pointer.y = (event.clientY - box.top) / scale;
      pointer.on = true;
      pointer.moved = performance.now();
      wake();
    };
    const release = () => {
      pointer.on = false;
      wake();
    };

    const resizes = new ResizeObserver(fit);
    const sight = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? true;
      if (onScreen) wake();
    });
    // The dots have their own colours on each page: drawn again at once, in the same frame as the page.
    const themes = new MutationObserver(() => {
      tone = toneNow();
      if (frame) paint(0);
      wake();
    });
    themes.observe(root, { attributes: true, attributeFilter: ['data-theme'] });

    let mounted = true;
    const start = () => {
      if (!mounted) return;
      resizes.observe(panel);
      for (const ink of type) resizes.observe(ink);
      sight.observe(panel);
      panel.addEventListener('pointermove', follow);
      panel.addEventListener('pointerleave', release);
      stillQuery.addEventListener('change', wake);
      hoverQuery.addEventListener('change', wake);
      // The name's width changes when its font arrives.
      document.fonts?.ready.then(() => frame && fit());
      fit();
    };
    // The still picture's dots may be coming in: take over once they are all there.
    const comingIn = [...panel.querySelectorAll<SVGElement>('.poster-still')].flatMap((still) => still.getAnimations?.({ subtree: true }) ?? []);
    if (comingIn.length) Promise.allSettled(comingIn.map((animation) => animation.finished)).then(start);
    else start();

    return () => {
      mounted = false;
      cancelAnimationFrame(request);
      window.clearTimeout(timer);
      resizes.disconnect();
      sight.disconnect();
      themes.disconnect();
      panel.removeEventListener('pointermove', follow);
      panel.removeEventListener('pointerleave', release);
      stillQuery.removeEventListener('change', wake);
      hoverQuery.removeEventListener('change', wake);
      panel.removeAttribute('data-live');
      frame = undefined;
    };
  }, []);

  return <canvas ref={canvasRef} className="poster-canvas" aria-hidden="true" />;
}
