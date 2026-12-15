import { Cell, NAME, QUIET, series } from './parts';
import type { Picture } from './Annotated';

/*
 * A few pictures in a row, numbered in order: the passes of a frame, the stages of a build. All
 * cropped to the first picture's shape so the row lines up. No JS.
 */

export interface Frame {
  /** An image import from the post's folder. */
  image: Picture;
  /** What this picture is, in a few words. It is also the picture's alt text. */
  name: string;
  /** One short sentence under the name. */
  note?: string;
}

interface FramesProps {
  /** What the pictures show together, in words, for screen readers. */
  label: string;
  frames: readonly Frame[];
  /** Pictures per row: 3 by default. Always 2 on a phone, and 1 on a narrow one when this is 2. */
  columns?: 2 | 3 | 4;
}

const GRID = {
  2: 'grid-cols-2 max-[25rem]:grid-cols-1',
  3: 'grid-cols-2 sm:grid-cols-3',
  4: 'grid-cols-2 sm:grid-cols-4',
} as const;

export function Frames({ label, frames, columns = 3 }: FramesProps) {
  const first = frames[0]?.image;
  const shape = first ? `${first.width} / ${first.height}` : undefined;
  return (
    <ol aria-label={label} className={`grid gap-4 ${GRID[columns]}`}>
      {frames.map((frame, index) => (
        <li key={frame.name} className="min-w-0">
          {/* Square, unlike a picture in the post text: here it is part of a figure. */}
          <img
            src={frame.image.src}
            width={frame.image.width}
            height={frame.image.height}
            alt={frame.name}
            loading="lazy"
            decoding="async"
            className="block w-full rounded-none! border border-line object-cover"
            style={{ aspectRatio: shape }}
          />
          <div className="mt-2.5 flex gap-2.5">
            <Cell color={series(0)}>{index + 1}</Cell>
            <div className="min-w-0 pt-1 sm:pt-1.5">
              <p className={NAME}>{frame.name}</p>
              {frame.note && <p className={QUIET}>{frame.note}</p>}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
