import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { useOnScreen, useReducedMotion, useStacked } from './stack/browser';
import { StackList } from './stack/StackList';
import { useStackDrawing } from './stack/useStackDrawing';

export interface StackLayer {
  id: string;
  name: string;
  /** Base colour of the slab, as #rrggbb. */
  color: string;
  /** A few things that live in this area. */
  items: { label: string; href: string }[];
}

interface Props {
  /** Top slab first. */
  layers: StackLayer[];
}

/** How long each area stays open while the drawing steps through them on its own. */
const CYCLE_MS = 3000;

/**
 * The areas of work as a pile of slabs drawn in dots, with a list beside it.
 * One area is open at a time: its slab pulls apart from the pile and its
 * entry in the list unfolds. Until someone touches it, it steps through the
 * areas from the bottom up on its own (not on phones, where the list is under the drawing).
 */
export default function Stack({ layers }: Props) {
  const figureRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [open, setOpen] = useState(layers.length - 1);
  const [userTookOver, setUserTookOver] = useState(false);
  const reducedMotion = useReducedMotion();
  // On a phone the list sits under the drawing and grows with the open area; stepping on its own
  // would move everything under it, so there it only changes when someone taps.
  const stacked = useStacked();
  // The drawing, not the whole figure: on a phone the list sits below it, and the list shouldn't
  // keep changing under a thumb once the drawing has scrolled away.
  // The top 56px is under the sticky header, so a drawing scrolled up behind it doesn't count as seen.
  const drawingOnScreen = useOnScreen(canvasRef, { rootMargin: '-56px 0px 0px 0px', threshold: 0.15 });
  const slabAtPoint = useStackDrawing(canvasRef, { layers, open, reducedMotion });

  // Step up through the areas, wrapping from the top back to the bottom,
  // until someone picks or touches one. Pauses while nobody can see the drawing.
  const stepping = !userTookOver && !reducedMotion && !stacked && drawingOnScreen;
  useEffect(() => {
    if (!stepping) return;
    // Not while the search is open over it: the list would move beside the menu as you type.
    const step = () => document.querySelector('.cmd-overlay') || setOpen((index) => (index - 1 + layers.length) % layers.length);
    const timer = window.setInterval(step, CYCLE_MS);
    return () => window.clearInterval(timer);
  }, [stepping, layers.length]);

  /** Someone picked an area themselves, so stop stepping through on our own. */
  const choose = (index: number) => {
    setUserTookOver(true);
    setOpen(index);
  };

  /** Pointing at an area opens it, unless that would close an entry someone is tabbing through. */
  const point = (index: number) => {
    if (figureRef.current?.querySelector('.stack-detail:focus-within')) return;
    choose(index);
  };

  const pointAtDrawing = (event: MouseEvent<HTMLCanvasElement>) => {
    const index = slabAtPoint(event.clientX, event.clientY);
    event.currentTarget.style.cursor = index >= 0 ? 'pointer' : '';
    if (index >= 0) point(index);
  };

  const clickDrawing = (event: MouseEvent<HTMLCanvasElement>) => {
    const index = slabAtPoint(event.clientX, event.clientY);
    if (index >= 0) choose(index);
  };

  return (
    // Any touch on the figure, even the start of a scroll, means someone is reading it: hold still.
    <div ref={figureRef} className="stack-figure" onPointerDown={() => setUserTookOver(true)}>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="block aspect-square w-full"
        onPointerMove={pointAtDrawing}
        onClick={clickDrawing}
      />
      <StackList layers={layers} open={open} onPoint={point} onChoose={choose} />
    </div>
  );
}
