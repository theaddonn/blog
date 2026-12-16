import { DATA, isCode, Legend, LegendKey, QUIET, series, VALUE } from './parts';

/*
 * How one to three things change along an ordered axis: frame time across builds, file size across
 * versions. Straight lines with square points, gridlines at the ticks, and each line's last value at
 * its end. A mark is a moment worth pointing at (a fix landing, a release): a rule down the plot
 * with a word above it. The lines are an SVG stretched to the plot; every label, and the points, are HTML laid
 * over it, so text keeps its size and the points stay square at any width. No JS.
 */

export interface Line {
  /** Shown in the legend, which appears when there are two lines or more. */
  name: string;
  /** One value per position on the x axis. */
  values: readonly number[];
}

interface LineChartProps {
  /** What the chart shows, in words, for screen readers. */
  label: string;
  /** The positions along the axis, in order, evenly spaced. */
  x: readonly string[];
  /** One to three lines. */
  lines: readonly Line[];
  /** The y-axis ticks: the first is the bottom, the last the top. */
  ticks: readonly number[];
  /** Written after the top tick, such as "ms". */
  unit?: string;
  /** One or two moments to point at: `at` is one of the `x` positions, `name` a word or two. */
  marks?: readonly { at: string; name: string }[];
}

const formatValue = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 }).format;

// The plot's height: 180px, 220px from 640px up.
const PLOT_HEIGHT = 'h-45 sm:h-55';

export function LineChart({ label, x, lines, ticks, unit, marks = [] }: LineChartProps) {
  const bottom = ticks[0] ?? 0;
  const top = ticks.at(-1) ?? 0;
  for (const line of lines) {
    // Better to fail the build than to draw a line off the plot or short of its axis.
    if (line.values.length !== x.length) throw new Error(`LineChart "${label}": "${line.name}" needs one value per x position.`);
    if (line.values.some((value) => value < bottom || value > top)) throw new Error(`LineChart "${label}": "${line.name}" runs outside the ticks.`);
  }

  if (marks.length > 2) throw new Error(`LineChart "${label}": at most two marks, or their words run into each other.`);
  for (const mark of marks) {
    if (!x.includes(mark.at)) throw new Error(`LineChart "${label}": the mark "${mark.name}" is at "${mark.at}", which is not on the x axis.`);
  }

  /** Across, in percent of the plot: evenly spaced, first and last at the edges. */
  const across = (index: number) => (x.length > 1 ? (index / (x.length - 1)) * 100 : 50);
  /** Down from the top, in percent of the plot. */
  const down = (value: number) => (1 - (value - bottom) / (top - bottom)) * 100;

  const tickLabel = (tick: number, index: number) => `${formatValue(tick)}${unit && index === ticks.length - 1 ? ` ${unit}` : ''}`;
  const ends = spreadApart(lines.map((line) => down(line.values.at(-1) ?? bottom)));
  const endLabels = lines.map((line) => formatValue(line.values.at(-1) ?? bottom));
  // More than six positions: the first, the last and every other one between, so the labels never touch.
  const shown = (index: number) => x.length <= 6 || index === x.length - 1 || (index % 2 === 0 && index < x.length - 2);

  return (
    <div role="img" aria-label={label}>
      {lines.length > 1 && (
        <Legend>
          {lines.map((line, index) => (
            <LegendKey key={line.name} color={series(index)}>
              {line.name}
            </LegendKey>
          ))}
        </Legend>
      )}

      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3" aria-hidden="true">
        {marks.length > 0 && (
          <>
            <div />
            <div className={`relative mb-1.5 h-4 ${QUIET}`}>
              {marks.map((mark, order) => {
                const index = x.indexOf(mark.at);
                const where = across(index);
                // One mark is centred on its rule. Of two, the first ends at its rule and the second starts
                // at its own, so their words can't meet. Near an end of the axis a word stays inside the plot.
                const place = where < 15 ? '' : where > 85 ? '-translate-x-full' : marks.length === 1 ? '-translate-x-1/2' : order === 0 ? '-translate-x-full' : '';
                return (
                  <span key={mark.at} className={`absolute top-0 leading-4 whitespace-nowrap ${place} ${isCode(mark.name) ? DATA : ''}`} style={{ left: `${across(index)}%` }}>
                    {mark.name}
                  </span>
                );
              })}
            </div>
            <div />
          </>
        )}
        {/* Each column of labels holds an invisible copy of its longest label, so it is exactly as wide as that. */}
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
          {marks.map((mark) => (
            <span key={mark.at} className="absolute inset-y-0 w-px -translate-x-1/2 bg-line-strong" style={{ left: `${across(x.indexOf(mark.at))}%` }} />
          ))}
          <svg className="absolute inset-0 size-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
            {lines.map((line, index) => (
              <polyline
                key={line.name}
                points={line.values.map((value, i) => `${across(i)},${down(value)}`).join(' ')}
                fill="none"
                stroke={series(index)}
                strokeWidth={1.5}
                strokeLinejoin="miter"
                // The SVG is stretched to the plot; this keeps the line 1.5px whatever the width.
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
          {lines.map((line, index) =>
            line.values.map((value, i) => (
              <span
                key={`${line.name}-${i}`}
                className="absolute size-1.5 -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${across(i)}%`, top: `${down(value)}%`, background: series(index) }}
              />
            )),
          )}
        </div>

        <div className={`relative ${PLOT_HEIGHT} ${VALUE} tabular-nums`}>
          <span className="invisible">{longest(endLabels)}</span>
          {lines.map((line, index) => (
            <span key={line.name} className="absolute left-0 -translate-y-1/2 whitespace-nowrap" style={{ top: `${ends[index]}%` }}>
              {endLabels[index]}
            </span>
          ))}
        </div>

        <div />
        <div className={`relative mt-1.5 h-5 ${DATA}`}>
          {x.map((position, index) =>
            shown(index) ? (
              <span
                key={position}
                // Centred under its point, the first and last too: the empty corners beside the axis take their overhang.
                className="absolute top-0 -translate-x-1/2 whitespace-nowrap"
                style={{ left: `${across(index)}%` }}
              >
                {position}
              </span>
            ) : null,
          )}
        </div>
        <div />
      </div>
    </div>
  );
}

const longest = (labels: readonly string[]) => labels.reduce((a, b) => (b.length > a.length ? b : a), '');

/**
 * Moves the end labels apart where two lines finish close together, so the numbers never overlap.
 * Positions are percent of the plot; 9% is a line of small mono text on the shorter, phone-sized plot.
 */
function spreadApart(positions: readonly number[]) {
  const GAP = 9;
  const order = positions.map((position, index) => ({ position, index })).sort((a, b) => a.position - b.position);
  for (let i = 1; i < order.length; i++) {
    order[i]!.position = Math.max(order[i]!.position, order[i - 1]!.position + GAP);
  }
  const result = [...positions];
  for (const { position, index } of order) result[index] = position;
  return result;
}
