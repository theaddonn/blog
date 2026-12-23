import { Legend, LegendKey, series } from './parts';

/*
 * Horizontal bars, one row per thing measured, drawn like the draw call chart: a name and a note in a
 * label column, a bar of one or more segments, the total after it, gridlines and an axis under it.
 * For times, sizes and counts side by side. No JS.
 */

export interface BarRow {
  /** What was measured. */
  name: string;
  /** One quiet line under the name: where or how it was measured. */
  note?: string;
  /** One number per segment. */
  values: readonly number[];
}

interface BarChartProps {
  /** What the chart shows, in words, for screen readers. */
  label: string;
  rows: readonly BarRow[];
  /** What each segment is, for the legend. The last of two or more is the neutral grey. */
  segments: readonly string[];
  /** The axis ticks; the last is the end of the scale. */
  ticks: readonly number[];
  /** How a number is written. Groups thousands by default. */
  format?: (value: number) => string;
}

const groupThousands = new Intl.NumberFormat('en-GB').format;

/** Ticks are written short (5k, 2M) when every one of them can be, so the axis stays quiet and even. */
const tickLabeller = (ticks: readonly number[]) => {
  const every = (step: number) => ticks.every((tick) => tick % step === 0);
  if (every(1_000_000)) return (tick: number) => (tick === 0 ? '0' : `${tick / 1_000_000}M`);
  if (every(1000)) return (tick: number) => (tick === 0 ? '0' : `${tick / 1000}k`);
  return groupThousands;
};

/** The colour of the nth segment: series colours, and the neutral grey for the last of two or more. */
const segmentColor = (index: number, count: number) => (count > 1 && index === count - 1 ? undefined : series(index));

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

/*
 * The bars share one track with the gridlines and the axis below them. On wide screens the labels
 * take a 12.5rem column plus a 1rem gap, so the track starts 13.5rem in; it always stops 3.5rem
 * (right-14) short of the edge to leave room for the number after the longest bar. On phones the
 * labels sit above the bars, so the gridlines and axis would run through them; there the number
 * after each bar is enough.
 */
export function BarChart({ label, rows, segments, ticks, format = groupThousands }: BarChartProps) {
  const end = ticks.at(-1) ?? 0;
  // Better to fail the build than to quietly draw a bar off the end of the axis.
  if (Math.max(...rows.map((row) => sum(row.values))) > end) {
    throw new Error(`BarChart "${label}": the last tick must cover the longest bar.`);
  }
  /** A position along the axis, as a CSS width or left. */
  const along = (value: number) => `${(value / end) * 100}%`;
  const tickLabel = tickLabeller(ticks);

  return (
    <div role="group" aria-label={label}>
      {segments.length > 1 && (
        <Legend>
          {segments.map((segment, index) => (
            <LegendKey key={segment} color={segmentColor(index, segments.length)}>
              {segment}
            </LegendKey>
          ))}
        </Legend>
      )}

      <div className="relative">
        {/* Down to the numbers under the axis, not through them. */}
        <div className="pointer-events-none absolute top-0 right-14 bottom-5 left-[13.5rem] max-sm:hidden" aria-hidden="true">
          {ticks.map((tick) => (
            <span key={tick} className="absolute inset-y-0 w-px bg-line" style={{ left: along(tick) }} />
          ))}
        </div>

        <div className="relative grid gap-1">
          {rows.map((row) => (
            <Row key={row.name} row={row} segments={segments} along={along} format={format} />
          ))}
        </div>

        <div className="relative mt-1 ml-[13.5rem] h-5 pr-14 max-sm:hidden" aria-hidden="true">
          <div className="relative h-full">
            {ticks.map((tick) => (
              <span
                key={tick}
                className="absolute top-1 -translate-x-1/2 font-mono text-2xs text-mute tabular-nums first:translate-x-0"
                style={{ left: along(tick) }}
              >
                {tickLabel(tick)}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({
  row,
  segments,
  along,
  format,
}: {
  row: BarRow;
  segments: readonly string[];
  along: (value: number) => string;
  format: (value: number) => string;
}) {
  // Empty segments are left out; the last one drawn gets the rounded end.
  const drawn = row.values.map((value, index) => ({ value, index })).filter(({ value }) => value > 0);
  const parts = segments.length > 1 ? row.values.map((value, index) => `${segments[index]} ${format(value)}`).join(', ') : '';
  return (
    <div
      role="img"
      aria-label={`${row.name}: ${format(sum(row.values))}${parts ? `; ${parts}` : ''}`}
      className="grid items-center gap-x-4 gap-y-1.5 py-2 sm:grid-cols-[12.5rem_1fr]"
    >
      <span className="min-w-0">
        <span className="block truncate text-sm leading-tight font-medium text-ink">{row.name}</span>
        {row.note && <span className="block text-xs text-mute">{row.note}</span>}
      </span>
      <span className="flex items-center pr-14">
        <span className="flex h-4.5 min-w-0 grow items-stretch gap-0.5">
          {drawn.map(({ value, index }, position) => (
            <span
              key={index}
              className={`${segmentColor(index, segments.length) ? '' : 'bg-line-strong'} ${position === drawn.length - 1 ? 'rounded-r-[3px]' : ''}`}
              // Even a tiny count gets a visible sliver.
              style={{ width: along(value), minWidth: 2, background: segmentColor(index, segments.length) }}
            />
          ))}
          <span className="ml-2 self-center bg-paper font-mono text-2xs whitespace-nowrap text-ink tabular-nums">{format(sum(row.values))}</span>
        </span>
      </span>
    </div>
  );
}
