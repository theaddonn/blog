import { Fragment } from 'react';
import { Bar, DATA, isCode, LABEL, QUIET, series } from './parts';

/*
 * The parts of a system and what sits on what: a game on an engine on an OS, a browser over a
 * CDN over a worker over a database. The kit's block diagram, drawn as a stack of rows rather than
 * free boxes and arrows so it never turns into a tangle. A named boundary between two layers is a
 * hairline across the stack. No JS.
 */

export interface LayerPart {
  /** The part's name: words (renderer) or an identifier (libc.so.6). */
  name: string;
  /** A figure at its right: a version, a size, a count. */
  data?: string;
  /** Fills it with `series(mark)`: the parts the post is about. Unmarked parts are empty boxes. */
  mark?: number;
}

export interface Layer {
  /** The layer's name, in the column at the left. */
  name: string;
  /** What the layer is made of, side by side. */
  parts: readonly LayerPart[];
  /** What separates it from the layer under it: "the network", "JNI", "system calls". */
  below?: string;
}

export function Layers({ label, layers }: { label: string; layers: readonly Layer[] }) {
  return (
    // One grid for the whole stack, so the name column is one width from top to bottom (Flow's, from a tablet up).
    <div role="list" aria-label={label} className="grid grid-cols-[minmax(0,1fr)] gap-y-0.75 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-x-4">
      {layers.map((layer, index) => (
        <Fragment key={`${index}-${layer.name}`}>
          {/* On a phone the name sits over its row, so the parts keep the full width, with room above it so it reads as the next layer's. */}
          <div role="listitem" className="col-span-full grid grid-cols-subgrid items-center not-first:mt-2.5 sm:not-first:mt-0">
            <p className={`mb-1.5 sm:mb-0 ${LABEL}`}>{layer.name}</p>
            <div className="flex flex-wrap gap-0.75">
              {layer.parts.map((part, partIndex) => (
                // Equal shares of the row, never narrower than 6rem: a row that can't fit them wraps.
                <div key={`${partIndex}-${part.name}`} className="min-w-24 flex-[1_1_6rem]">
                  <Bar look={part.mark === undefined ? 'open' : 'filled'} color={part.mark === undefined ? undefined : series(part.mark)} name={part.name} data={part.data} />
                </div>
              ))}
            </div>
          </div>
          {layer.below && index < layers.length - 1 && (
            <div role="listitem" className="col-span-full mt-3 flex items-center gap-3 sm:my-2.5 sm:grid sm:grid-cols-subgrid sm:gap-x-4">
              <p className={`flex-none ${isCode(layer.below) ? DATA : QUIET}`}>{layer.below}</p>
              <span className="h-px grow bg-line-strong" aria-hidden="true" />
            </div>
          )}
        </Fragment>
      ))}
    </div>
  );
}
