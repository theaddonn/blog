import type { CSSProperties } from 'react';
import { Bar, LABEL, series } from './parts';

/*
 * One thing wrapped in another: a game packet inside a reliability layer inside a UDP datagram.
 * One row per layer, each a step further right, so the nesting reads as a staircase: the layer's
 * own header in colour, then an empty box where the layer inside it sits. No JS.
 */

export interface EnvelopeLayer {
  /** The layer's name: words (reliability layer) or an identifier (UDP). */
  name: string;
  /** The size of this layer's own header, such as "8 bytes". The innermost layer, the payload, has none. */
  header?: string;
  /** A few words about it, beside the diagram (under its row on a phone). */
  note?: string;
}

export function Envelope({ label, layers }: { label: string; layers: readonly EnvelopeLayer[] }) {
  const hasNotes = layers.some((layer) => layer.note);
  return (
    <ol className={`grid gap-x-4 gap-y-0.75 ${hasNotes ? 'grid-cols-[minmax(0,1fr)] sm:grid-cols-[minmax(0,1fr)_12rem]' : 'grid-cols-[minmax(0,1fr)]'}`} aria-label={label}>
      {layers.map((layer, index) => {
        const inner = index === layers.length - 1;
        // The step to the right, a multiple of the row's place in the stack.
        const step = { '--step': index } as CSSProperties;
        return (
          <li key={`${index}-${layer.name}`} className="col-span-full grid grid-cols-subgrid" style={step}>
            <div className="flex min-w-0 gap-0.75 pl-[calc(var(--step)*1.25rem)] sm:pl-[calc(var(--step)*2.5rem)]">
              {inner ? (
                <div className="min-w-0 grow">
                  <Bar color={series(index)} name={layer.name} data={layer.header} />
                </div>
              ) : (
                <>
                  <div className="min-w-0 shrink">
                    <Bar color={series(index)} name={layer.name} data={layer.header} />
                  </div>
                  {/* Where the next layer sits. */}
                  <div className="min-w-6 grow basis-6" aria-hidden="true">
                    <Bar look="empty" name="" />
                  </div>
                </>
              )}
            </div>
            {layer.note && (
              <>
                <p className={`hidden self-center sm:block ${LABEL}`}>{layer.note}</p>
                <p className={`mt-1 mb-2 pl-[calc(var(--step)*1.25rem)] sm:hidden ${LABEL}`}>{layer.note}</p>
              </>
            )}
          </li>
        );
      })}
    </ol>
  );
}
