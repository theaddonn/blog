import { Cell, DATA, isCode, LABEL, Legend, LegendKey, QUIET, series, Swatch, VALUE } from './parts';

/*
 * Things that last, on one shared axis: an object's lifetime in a use-after-free, what each thread
 * does over a frame, which versions a bug affects. The bar chart turned into lanes: a name at the
 * left, a track of one cell per row, and on it a block from where each stretch starts to where it
 * ends. A moment is a small square on its point. A mark is a rule down every row with a word above
 * it, as on the line chart. No JS.
 */

export interface Span {
  /** Where it starts, on the axis. */
  from: number;
  /** Where it ends; the same as `from` for a moment, drawn as a square. */
  to: number;
  /** A word or an identifier on it, clipped when the block is too narrow. */
  text?: string;
  /** Which of `kinds` it is: its series colour. 0 by default. */
  kind?: number;
  /** `outline` for a stretch that is uncertain or only possible. */
  look?: 'filled' | 'outline';
}

export interface SpanRow {
  /** What lasts: an object, a thread, a product. */
  name: string;
  spans: readonly Span[];
}

interface SpansProps {
  /** What the figure shows, in words, for screen readers. */
  label: string;
  /** The axis: the first is its left end, the last its right end, a gridline at each. */
  ticks: readonly number[];
  /** What to write under each tick instead of its number: versions, builds. */
  tickNames?: readonly string[];
  /** Written after the last tick, such as "ms". */
  unit?: string;
  rows: readonly SpanRow[];
  /** What each kind is, for the legend, by index. */
  kinds?: readonly string[];
  /** One or two moments to point at across all rows: a free(), a release. */
  marks?: readonly { at: number; name: string }[];
}

const formatValue = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 }).format;

// The width of a mono label at text-2xs, per character, and the room the tracks have at their
// narrowest: on a 390px phone (names above) and at 640px (the name column beside them).
const CHAR = 7.2;
const PHONE_TRACK = 300;
const TABLET_TRACK = 342;

export function Spans({ label, ticks, tickNames, unit, rows, kinds, marks = [] }: SpansProps) {
  const start = ticks[0] ?? 0;
  const end = ticks.at(-1) ?? 0;
  // Better to fail the build than to draw a block off the axis or backwards.
  if (ticks.length < 2 || ticks.some((tick, index) => index > 0 && tick <= ticks[index - 1]!)) throw new Error(`Spans "${label}": the ticks must be two or more, in increasing order.`);
  if (tickNames && tickNames.length !== ticks.length) throw new Error(`Spans "${label}": one tick name per tick.`);
  for (const row of rows) {
    for (const span of row.spans) {
      if (span.to < span.from) throw new Error(`Spans "${label}": a span on "${row.name}" ends at ${span.to}, before it starts at ${span.from}.`);
      if (span.from < start || span.to > end) throw new Error(`Spans "${label}": a span on "${row.name}" lies outside the ticks.`);
      if (kinds && (span.kind ?? 0) >= kinds.length) throw new Error(`Spans "${label}": a span on "${row.name}" is of kind ${span.kind}, which has no name in kinds.`);
    }
  }
  if (marks.length > 2) throw new Error(`Spans "${label}": at most two marks, or their words run into each other.`);
  for (const mark of marks) {
    if (mark.at < start || mark.at > end) throw new Error(`Spans "${label}": the mark "${mark.name}" lies outside the ticks.`);
  }

  /** Across, in percent of the track. */
  const across = (value: number) => ((value - start) / (end - start)) * 100;
  const tickLabel = (index: number) => `${tickNames?.[index] ?? formatValue(ticks[index]!)}${unit && index === ticks.length - 1 ? ` ${unit}` : ''}`;
  const labels = ticks.map((_, index) => tickLabel(index));
  /** A point on the axis in words: the tick's name when it is on one. */
  const spoken = (value: number) => (tickNames && ticks.includes(value) ? tickNames[ticks.indexOf(value)]! : `${formatValue(value)}${unit ? ` ${unit}` : ''}`);

  // Labels that would touch on the narrowest track: the first, the last and every other one between.
  // The first label lies wholly right of its line and the last wholly left of its own; the rest are centred.
  const reach = (index: number, side: 'left' | 'right') =>
    labels[index]!.length * CHAR * (index === 0 ? (side === 'right' ? 1 : 0) : index === ticks.length - 1 ? (side === 'left' ? 1 : 0) : 0.5);
  const crowded = (width: number) =>
    ticks.some((tick, index) => index > 0 && ((tick - ticks[index - 1]!) / (end - start)) * width < reach(index - 1, 'right') + reach(index, 'left') + 8);
  const thin = crowded(TABLET_TRACK) ? 'hidden' : crowded(PHONE_TRACK) ? 'max-sm:hidden' : '';
  const shown = (index: number) => index === ticks.length - 1 || (index % 2 === 0 && index < ticks.length - 2);

  return (
    <div role="group" aria-label={label}>
      {kinds && kinds.length > 0 && (
        <Legend>
          {kinds.map((kind, index) => (
            <LegendKey key={kind} color={series(index)}>
              {kind}
            </LegendKey>
          ))}
        </Legend>
      )}

      {marks.length > 0 && (
        <div className="sm:pl-[13.5rem]" aria-hidden="true">
          <div className={`relative mb-1.5 h-4 ${QUIET}`}>
            {marks.map((mark, order) => {
              const where = across(mark.at);
              // As on the line chart: one mark is centred on its rule; of two, the first ends at its rule and
              // the second starts at its own, so their words can't meet. Near an end a word stays inside.
              const place = where < 15 ? '' : where > 85 ? '-translate-x-full' : marks.length === 1 ? '-translate-x-1/2' : order === 0 ? '-translate-x-full' : '';
              return (
                <span key={`${mark.at}-${mark.name}`} className={`absolute top-0 leading-4 whitespace-nowrap ${place} ${isCode(mark.name) ? DATA : ''}`} style={{ left: `${where}%` }}>
                  {mark.name}
                </span>
              );
            })}
          </div>
        </div>
      )}

      <div className="relative">
        {/* The gridlines and the marks' rules run through every row. On a phone the names sit over the
            tracks, and paper behind them keeps the lines from running through their words. */}
        <div className="pointer-events-none absolute inset-y-0 right-0 left-0 sm:left-[13.5rem]" aria-hidden="true">
          {ticks.map((tick, index) => (
            <span key={tick} className="absolute inset-y-0 w-px bg-line" style={{ left: index === ticks.length - 1 ? 'calc(100% - 1px)' : `${across(tick)}%` }} />
          ))}
          {marks.map((mark) => (
            <span key={`${mark.at}-${mark.name}`} className="absolute inset-y-0 w-px -translate-x-1/2 bg-line-strong" style={{ left: `${across(mark.at)}%` }} />
          ))}
        </div>

        <div className="relative grid grid-cols-[minmax(0,1fr)] gap-y-0.75 sm:grid-cols-[12.5rem_minmax(0,1fr)] sm:gap-x-4">
          {rows.map((row) => (
            <div
              key={row.name}
              role="img"
              aria-label={`${row.name}: ${row.spans
                .map((span) => `${[span.text, kinds?.[span.kind ?? 0]].filter(Boolean).join(', ') || 'from'} ${span.from === span.to ? `at ${spoken(span.from)}` : `${spoken(span.from)} to ${spoken(span.to)}`}`)
                .join('; ')}`}
              className="col-span-full grid grid-cols-subgrid items-center not-first:mt-2.5 sm:not-first:mt-0"
            >
              <p className="mb-1.5 truncate sm:mb-0">
                <span className={`bg-paper ${isCode(row.name) ? `font-medium ${VALUE}` : 'text-sm leading-tight font-medium text-ink'}`}>{row.name}</span>
              </p>
              <Track spans={row.spans} across={across} start={start} end={end} />
            </div>
          ))}
        </div>
      </div>

      <div className={`relative mt-1 h-5 sm:ml-[13.5rem] ${DATA}`} aria-hidden="true">
        {labels.map((text, index) => (
          <span
            key={ticks[index]}
            // The first starts at its line and the last ends at its own, so the axis stays inside the figure.
            className={`absolute top-1 whitespace-nowrap ${index === 0 ? '' : index === ticks.length - 1 ? '-translate-x-full' : '-translate-x-1/2'} ${shown(index) ? '' : thin}`}
            style={{ left: `${across(ticks[index]!)}%` }}
          >
            {text}
          </span>
        ))}
      </div>
    </div>
  );
}

function Track({ spans, across, start, end }: { spans: readonly Span[]; across: (value: number) => number; start: number; end: number }) {
  const stretches = spans.filter((span) => span.to > span.from);
  return (
    <div className="relative h-7 sm:h-8">
      {stretches.map((span, index) => {
        // Blocks that touch sit a cell gap (3px) apart, the gap centred on the point they share.
        const before = stretches.some((other) => other !== span && other.to === span.from) ? 1.5 : 0;
        const after = stretches.some((other) => other !== span && other.from === span.to) ? 1.5 : 0;
        return (
          <span
            key={index}
            className="absolute inset-y-0 grid grid-cols-[minmax(0,1fr)] overflow-hidden"
            style={{ left: `calc(${across(span.from)}% + ${before}px)`, width: `calc(${across(span.to) - across(span.from)}% - ${before + after}px)` }}
          >
            <Cell color={series(span.kind ?? 0)} look={span.look ?? 'filled'} wide>
              <span className="whitespace-nowrap">{span.text}</span>
            </Cell>
          </span>
        );
      })}
      {spans
        .filter((span) => span.to === span.from)
        .map((span, index) => {
          // Its words go on the side of the square with more free track.
          const left = Math.max(start, ...stretches.filter((other) => other.to <= span.from).map((other) => other.to));
          const right = Math.min(end, ...stretches.filter((other) => other.from >= span.from).map((other) => other.from));
          const leftward = span.from - left > right - span.from;
          return (
            <span
              key={`moment-${index}`}
              className={`absolute top-1/2 flex -translate-y-1/2 items-center gap-2 ${leftward ? 'flex-row-reverse' : ''}`}
              style={leftward ? { right: `calc(${100 - across(span.from)}% - 5px)` } : { left: `calc(${across(span.from)}% - 5px)` }}
            >
              <Swatch color={series(span.kind ?? 0)} look={span.look ?? 'filled'} />
              {span.text && <span className={`bg-paper whitespace-nowrap ${isCode(span.text) ? VALUE : LABEL}`}>{span.text}</span>}
            </span>
          );
        })}
    </div>
  );
}
