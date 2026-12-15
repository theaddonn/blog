import { CELL_GAP, DATA, series, VALUE } from './parts';

/*
 * How many of each: a distribution, counts per bucket. The bar chart stood upright, on the line
 * chart's plot: one column per bin standing on the bottom gridline, its value above it when there
 * are few enough to read. No JS.
 */

export interface Bin {
  /** The bucket, written under its column, short ("64", "1–2 ms"). */
  name: string;
  value: number;
}

interface ColumnsProps {
  /** What the chart shows, in words, for screen readers. */
  label: string;
  bins: readonly Bin[];
  /** The y-axis ticks, from 0; the last is the top. */
  ticks: readonly number[];
  /** Written after the top tick, such as "packets". */
  unit?: string;
  /** How a value above a column is written. */
  format?: (value: number) => string;
}

const groupThousands = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 }).format;

// The plot's height, the line chart's: 180px, 220px from 640px up.
const PLOT_HEIGHT = 'h-45 sm:h-55';

export function Columns({ label, bins, ticks, unit, format = groupThousands }: ColumnsProps) {
  const top = ticks.at(-1) ?? 0;
  // Better to fail the build than to draw a column off the plot or standing on nothing.
  if (ticks[0] !== 0) throw new Error(`Columns "${label}": the first tick must be 0, where the columns stand.`);
  if (bins.some((bin) => bin.value < 0 || bin.value > top)) throw new Error(`Columns "${label}": a bin runs outside the ticks.`);

  /** Down from the top, in percent of the plot. */
  const down = (value: number) => (1 - value / top) * 100;
  const tickLabel = (tick: number, index: number) => `${groupThousands(tick)}${unit && index === ticks.length - 1 ? ` ${unit}` : ''}`;
  const withValues = bins.length <= 12;
  // On a phone, with more than six bins, the first, the last and every other one between, so the names never touch.
  const crowded = (index: number) => bins.length > 6 && index !== bins.length - 1 && (index % 2 === 1 || index === bins.length - 2);

  return (
    <div role="img" aria-label={label}>
      {/* A few bins don't stretch into slabs: a column is never wider than 5rem. */}
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3" style={{ maxWidth: `${bins.length * 5 + 3}rem` }} aria-hidden="true">
        {/* An invisible copy of the longest tick label makes the column exactly as wide as that. */}
        <div className={`relative ${PLOT_HEIGHT} text-right ${DATA}`}>
          <span className="invisible">{longest(ticks.map(tickLabel))}</span>
          {ticks.map((tick, index) => (
            <span key={tick} className="absolute right-0 -translate-y-1/2 whitespace-nowrap" style={{ top: `${down(tick)}%` }}>
              {tickLabel(tick, index)}
            </span>
          ))}
        </div>

        <div className={`relative ${PLOT_HEIGHT}`}>
          {ticks.map((tick) => (
            <span key={tick} className="absolute inset-x-0 h-px bg-line" style={{ top: `${down(tick)}%` }} />
          ))}
          <div className={`absolute inset-0 flex ${CELL_GAP}`}>
            {bins.map((bin) => (
              <div key={bin.name} className="relative min-w-0 flex-1">
                <span className="absolute inset-x-0 bottom-0 rounded-t-[3px]" style={{ height: `${100 - down(bin.value)}%`, background: series(0) }} />
                {withValues && (
                  <span
                    className={`absolute inset-x-0 mb-1 text-center whitespace-nowrap tabular-nums ${VALUE}`}
                    style={{ bottom: `${100 - down(bin.value)}%` }}
                  >
                    {format(bin.value)}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        <div />
        <div className={`mt-1.5 flex h-5 ${CELL_GAP} ${DATA}`}>
          {bins.map((bin, index) => (
            <span key={bin.name} className={`flex min-w-0 flex-1 justify-center whitespace-nowrap ${crowded(index) ? 'max-sm:invisible' : ''}`}>
              {bin.name}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

const longest = (labels: readonly string[]) => labels.reduce((a, b) => (b.length > a.length ? b : a), '');
