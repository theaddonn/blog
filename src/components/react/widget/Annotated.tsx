import { Cell, NAME, QUIET, series } from './parts';

/*
 * A picture with numbered marks on it, and what each mark is in a list beside it: a screenshot of a
 * tool, a build photo with its parts, a board with its pins. The marks are all one colour; their
 * numbers tell them apart. No JS.
 */

export interface Picture {
  src: string;
  width: number;
  height: number;
}

export interface Mark {
  /** The mark's centre, in percent of the picture's width. */
  x: number;
  /** The mark's centre, in percent of the picture's height. */
  y: number;
  name: string;
  /** One short sentence under the name. */
  note?: string;
}

interface AnnotatedProps {
  /** What the figure shows, in words, for screen readers. */
  label: string;
  /** An image import from the post's folder. */
  image: Picture;
  alt: string;
  marks: readonly Mark[];
}

export function Annotated({ label, image, alt, marks }: AnnotatedProps) {
  const mark = series(0);
  return (
    <div role="group" aria-label={label} className="lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:items-start lg:gap-6">
      <div className="relative">
        {/* Square, unlike a picture in the post text: here it is part of a figure. */}
        <img src={image.src} width={image.width} height={image.height} alt={alt} loading="lazy" decoding="async" className="block w-full rounded-none! border border-line" />
        {marks.map((point, index) => (
          // A ring in the page's colour, so the mark holds on any picture.
          <span
            key={point.name}
            className="absolute flex -translate-x-1/2 -translate-y-1/2 ring-2 ring-paper"
            style={{ left: `${point.x}%`, top: `${point.y}%` }}
            aria-hidden="true"
          >
            <Cell color={mark}>{index + 1}</Cell>
          </span>
        ))}
      </div>

      <ol className="mt-5 grid gap-3 lg:mt-0">
        {marks.map((point, index) => (
          <li key={point.name} className="flex gap-2.5">
            <Cell color={mark}>{index + 1}</Cell>
            <div className="min-w-0 pt-1 sm:pt-1.5">
              <p className={NAME}>{point.name}</p>
              {point.note && <p className={QUIET}>{point.note}</p>}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
