import { NAME, QUIET } from './parts';
import type { Picture } from './Annotated';

/*
 * Two pictures of the same thing side by side: before and after a fix, expected against actual, two
 * settings. The default way to compare pictures; `BeforeAfter` is for a difference too small to see
 * this way. Both are cropped to the left picture's shape so their edges line up. Stacked on a
 * phone. No JS.
 */

interface PairProps {
  /** What the figure compares, in words, for screen readers. */
  label: string;
  /** Sets the shape of both. */
  left: Picture;
  /** Cropped to the left picture's shape. */
  right: Picture;
  /** What both pictures show; each gets its name after it. */
  alt: string;
  /** The two pictures' names, under them. "before" and "after" by default. */
  names?: readonly [string, string];
  /** One short sentence under each name. */
  notes?: readonly [string, string];
}

export function Pair({ label, left, right, alt, names = ['before', 'after'], notes }: PairProps) {
  const shape = `${left.width} / ${left.height}`;
  return (
    <div role="group" aria-label={label} className="grid gap-4 sm:grid-cols-2">
      {[left, right].map((picture, index) => (
        <div key={index} className="min-w-0">
          {/* Square, unlike a picture in the post text: here it is part of a figure. */}
          <img
            src={picture.src}
            width={picture.width}
            height={picture.height}
            alt={`${alt}, ${names[index]}`}
            loading="lazy"
            decoding="async"
            className="block w-full rounded-none! border border-line object-cover"
            style={{ aspectRatio: shape }}
          />
          <div className="mt-2.5">
            <p className={NAME}>{names[index]}</p>
            {notes && <p className={QUIET}>{notes[index]}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}
