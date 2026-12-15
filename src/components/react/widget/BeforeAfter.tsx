import { useState } from 'react';
import { RangeSlider } from './controls';
import { QUIET } from './parts';
import type { Picture } from './Annotated';

/*
 * Two pictures of the same view, one over the other, split by a line: a rendering fix, a build
 * before and after. The split is moved with the slider under the picture, not by dragging on it,
 * so a swipe on a phone still scrolls the page. Interactive: mount it with `client:visible`.
 */

interface BeforeAfterProps {
  /** What the figure compares, in words, for screen readers. */
  label: string;
  /** Sets the box's shape. */
  before: Picture;
  /** Cropped to the before picture's shape. */
  after: Picture;
  /** What both pictures show; each gets its name after it. */
  alt: string;
  /** The two pictures' names, under their corners. "before" and "after" by default. */
  names?: readonly [string, string];
}

// Both pictures fill the box exactly; a picture in the post text has its own border and corners.
const LAYER = 'absolute inset-0 w-full h-full! rounded-none! border-0! object-cover';

export function BeforeAfter({ label, before, after, alt, names = ['before', 'after'] }: BeforeAfterProps) {
  const [split, setSplit] = useState(50);
  return (
    <div role="group" aria-label={label}>
      <div className="relative border border-line" style={{ aspectRatio: `${before.width} / ${before.height}` }}>
        <img src={before.src} width={before.width} height={before.height} alt={`${alt}, ${names[0]}`} loading="lazy" decoding="async" className={LAYER} />
        <img
          src={after.src}
          width={after.width}
          height={after.height}
          alt={`${alt}, ${names[1]}`}
          loading="lazy"
          decoding="async"
          className={LAYER}
          style={{ clipPath: `inset(0 0 0 ${split}%)` }}
        />
        <span className="absolute inset-y-0 w-px bg-ink" style={{ left: `${split}%` }} aria-hidden="true" />
      </div>
      <div className={`mt-1.5 flex justify-between gap-4 ${QUIET}`}>
        <span>{names[0]}</span>
        <span>{names[1]}</span>
      </div>
      <div className="mt-4">
        <RangeSlider label="split" value={split} min={0} max={100} onChange={setSplit} format={(value) => `${value}%`} />
      </div>
    </div>
  );
}
