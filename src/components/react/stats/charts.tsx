/**
 * The charts, drawn by hand in SVG and CSS at the size they're shown (no viewBox scaling, so the
 * type stays the site's size). Each has a line of values above it that follows the pointer or the
 * arrow keys and, with nothing picked, shows the totals: so every value can be read on a phone too,
 * and each can be swapped for its table.
 */

import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import type { Stats } from '@/lib/stats/types';
import { dayLabel, num, pct } from './format';

/** The width a chart has to draw in, followed as the window changes. */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    setWidth(element.clientWidth);
    const observer = new ResizeObserver(([entry]) => setWidth(entry!.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Round numbers for an axis: 0 up to just past the largest value, in two to four steps. */
function niceTicks(max: number): number[] {
  if (max <= 0) return [0, 1];
  const raw = max / 3;
  const size = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * size).find((s) => s >= raw)!;
  const ticks: number[] = [];
  for (let t = 0; t < max + step; t += step) ticks.push(Math.round(t * 1000) / 1000);
  return ticks;
}

/** A column grown from the baseline, its top corners rounded. */
function column(x: number, width: number, base: number, top: number): string {
  const height = base - top;
  if (height <= 0) return '';
  const r = Math.min(width >= 6 ? 4 : 0, height, width / 2);
  return `M${x},${base}V${top + r}Q${x},${top} ${x + r},${top}H${x + width - r}Q${x + width},${top} ${x + width},${top + r}V${base}Z`;
}

/** Arrow keys move the picked point; Home and End jump. Shared by the charts that have one. */
function stepWith(event: KeyboardEvent, current: number | null, count: number, set: (index: number | null) => void) {
  const from = current ?? count - 1;
  const to = { ArrowLeft: from - 1, ArrowRight: from + 1, Home: 0, End: count - 1 }[event.key];
  if (to === undefined) {
    if (event.key === 'Escape') set(null);
    return;
  }
  event.preventDefault();
  set(Math.max(0, Math.min(count - 1, current === null && event.key.startsWith('Arrow') ? from : to)));
}

/** A chart, or the same numbers as a table. */
export function ChartOrTable({ label, chart, table }: { label: string; chart: ReactNode; table: ReactNode }) {
  const [asTable, setAsTable] = useState(false);
  return (
    <div>
      {asTable ? table : chart}
      <div className="stats-toggle" role="group" aria-label={`${label}: show as`}>
        <button type="button" className="sort-btn" aria-pressed={!asTable} onClick={() => setAsTable(false)}>
          chart
        </button>
        <button type="button" className="sort-btn" aria-pressed={asTable} onClick={() => setAsTable(true)}>
          table
        </button>
      </div>
    </div>
  );
}

/** One entry in a chart's line of values: its key, its number, its name. */
function Reading({ mark, value, name }: { mark: 'bar' | 'line' | 'machine'; value: string; name: string }) {
  return (
    <span className="stats-reading">
      <span className={`stats-key stats-key-${mark}`} aria-hidden="true" />
      <span className="stats-reading-value mono">{value}</span>
      <span className="stats-reading-name">{name}</span>
    </span>
  );
}

const DAY_HEIGHT = 190;
const AXIS = 24;

/** Per day: people's views as columns, the visitors among them as a line, machine fetches as a grey line. */
export function DayChart({ days }: { days: Stats['days'] }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [picked, setPicked] = useState<number | null>(null);
  const n = days.length;

  const totals = days.reduce(
    (sum, day) => ({ views: sum.views + day.views, machines: sum.machines + day.machines }),
    { views: 0, machines: 0 },
  );
  const ticks = niceTicks(Math.max(1, ...days.map((day) => Math.max(day.views, day.machines))));
  const top = ticks.at(-1)!;
  const left = Math.max(...ticks.map((t) => num(t).length)) * 7.5 + 10;
  const plot = Math.max(0, width - left);
  const slot = n ? plot / n : 0;
  // Columns take about half their slot, so thirty of them read as a rhythm, not a wall.
  const barWidth = Math.max(1, Math.min(16, slot >= 4 ? slot * 0.5 : slot - 1));
  const y = (value: number) => 6 + (DAY_HEIGHT - 6) * (1 - value / top);
  const cx = (index: number) => left + slot * (index + 0.5);
  const line = (key: 'visitors' | 'machines') => days.map((day, index) => `${index ? 'L' : 'M'}${cx(index)},${y(day[key])}`).join('');

  // Dates under the axis: as many as fit, counted back from the last day so the newest is always named.
  const every = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(plot / 64))));
  const labelled = days.map((_, index) => index).filter((index) => (n - 1 - index) % every === 0);

  function pointAt(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const index = Math.floor((event.clientX - box.left - left) / slot);
    setPicked(index >= 0 && index < n ? index : null);
  }

  const day = picked === null ? null : days[picked]!;

  return (
    <div ref={ref} className="stats-chart">
      <p className="stats-readout" aria-live="polite">
        <Reading mark="bar" value={num(day ? day.views : totals.views)} name="views" />
        {/* Visitors per day don't add up (one person can come on several days), so with no day picked the line is only named. */}
        {day ? <Reading mark="line" value={num(day.visitors)} name="visitors" /> : <Reading mark="line" value="" name="visitors a day" />}
        <Reading mark="machine" value={num(day ? day.machines : totals.machines)} name="machine fetches" />
        <span className="stats-readout-when mono">{day ? dayLabel(day.day) : `${n} days · pick one`}</span>
      </p>
      {width > 0 && (
        <svg
          width={width}
          height={DAY_HEIGHT + AXIS}
          role="img"
          aria-label={`Views, visitors and machine fetches per day over ${n} days: ${num(totals.views)} views and ${num(totals.machines)} machine fetches in all. Arrow keys step through the days.`}
          tabIndex={0}
          className="stats-svg"
          onPointerMove={pointAt}
          onPointerDown={pointAt}
          onPointerLeave={(event) => event.pointerType === 'mouse' && setPicked(null)}
          onKeyDown={(event) => stepWith(event, picked, n, setPicked)}
          onBlur={() => setPicked(null)}
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line className="stats-grid" x1={left} x2={width} y1={y(tick)} y2={y(tick)} />
              <text className="stats-tick" x={left - 8} y={y(tick)} dy="0.32em" textAnchor="end">
                {num(tick)}
              </text>
            </g>
          ))}
          {day && <rect className="stats-cross" x={cx(picked!) - slot / 2} width={slot} y={0} height={DAY_HEIGHT} />}
          {days.map((d, index) => (
            <path key={d.day} className="stats-col" d={column(cx(index) - barWidth / 2, barWidth, y(0), y(d.views))} />
          ))}
          <path className="stats-line-machine" d={line('machines')} />
          <path className="stats-line-halo" d={line('visitors')} />
          <path className="stats-line" d={line('visitors')} />
          {day && (
            <>
              <circle className="stats-dot-machine" cx={cx(picked!)} cy={y(day.machines)} r={4} />
              <circle className="stats-dot" cx={cx(picked!)} cy={y(day.visitors)} r={4} />
            </>
          )}
          {labelled.map((index) => (
            <text
              key={index}
              className="stats-tick"
              x={Math.min(Math.max(cx(index), left + 18), width - 18)}
              y={DAY_HEIGHT + 17}
              textAnchor="middle"
            >
              {days[index]!.day.slice(5)}
            </text>
          ))}
        </svg>
      )}
    </div>
  );
}

const REACH_HEIGHT = 170;

/** How far into a post its readers got: the share of its readings that reached each tenth of the text. */
export function ReachChart({ reached }: { reached: number[] }) {
  // The first point is every reading looked at: the whole the rest are shares of.
  const views = reached[0] ?? 0;
  const [ref, width] = useWidth<HTMLDivElement>();
  const [picked, setPicked] = useState<number | null>(null);
  const share = (count: number) => (views ? count / views : 0);
  const left = 44;
  const right = 12;
  const plot = Math.max(0, width - left - right);
  const x = (index: number) => left + (plot * index) / (reached.length - 1);
  const y = (fraction: number) => 8 + (REACH_HEIGHT - 8) * (1 - fraction);
  const path = reached.map((count, index) => `${index ? 'L' : 'M'}${x(index)},${y(share(count))}`).join('');
  const shown = picked ?? reached.length - 1;
  const count = reached[shown] ?? 0;

  function pointAt(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const index = Math.round(((event.clientX - box.left - left) / plot) * (reached.length - 1));
    setPicked(Math.max(0, Math.min(reached.length - 1, index)));
  }

  return (
    <div ref={ref} className="stats-chart">
      <p className="stats-readout" aria-live="polite">
        <Reading mark="line" value={pct(count, views)} name={`of readings got ${shown === 10 ? 'to the end' : `${shown * 10}% in`}`} />
        <span className="stats-readout-when mono">
          {num(count)} of {num(views)}
        </span>
      </p>
      {width > 0 && (
        <svg
          width={width}
          height={REACH_HEIGHT + AXIS}
          role="img"
          aria-label={`How far readers got: ${reached.map((c, i) => `${i * 10}% of the text ${pct(c, views)}`).join(', ')}.`}
          tabIndex={0}
          className="stats-svg"
          onPointerMove={pointAt}
          onPointerDown={pointAt}
          onPointerLeave={(event) => event.pointerType === 'mouse' && setPicked(null)}
          onKeyDown={(event) => stepWith(event, picked, reached.length, setPicked)}
          onBlur={() => setPicked(null)}
        >
          {[0, 0.5, 1].map((tick) => (
            <g key={tick}>
              <line className="stats-grid" x1={left} x2={width - right} y1={y(tick)} y2={y(tick)} />
              <text className="stats-tick" x={left - 8} y={y(tick)} dy="0.32em" textAnchor="end">
                {tick * 100}%
              </text>
            </g>
          ))}
          <line className="stats-cross-line" x1={x(shown)} x2={x(shown)} y1={y(1)} y2={y(0)} />
          <path className="stats-line-accent" d={path} />
          <circle className="stats-dot-accent" cx={x(shown)} cy={y(share(count))} r={4} />
          {[0, 5, 10].map((index) => (
            <text
              key={index}
              className="stats-tick"
              x={x(index)}
              y={REACH_HEIGHT + 17}
              textAnchor={index === 0 ? 'start' : index === 10 ? 'end' : 'middle'}
            >
              {index === 0 ? 'start' : index === 10 ? 'end' : 'halfway'}
            </text>
          ))}
        </svg>
      )}
    </div>
  );
}

/** Fixed buckets of how long post views lasted, as columns with their counts on top. */
export function Histogram({ buckets }: { buckets: Stats['durations'] }) {
  const max = Math.max(1, ...buckets.map((b) => b.views));
  const total = buckets.reduce((sum, b) => sum + b.views, 0);
  return (
    <ol className="stats-histogram" aria-label="How long post views lasted">
      {buckets.map((bucket) => (
        <li key={bucket.label}>
          <span className="stats-histogram-value mono">{pct(bucket.views, total)}</span>
          <span className="stats-histogram-track" aria-hidden="true">
            <span style={{ height: `${(bucket.views / max) * 100}%` }} />
          </span>
          <span className="stats-histogram-label">
            {/* "10 s" never breaks between the number and its unit. */}
            {bucket.label.replace(/ (s|min)\b/g, '\u00a0$1')}
            <span className="sr-only">: {num(bucket.views)} views</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
/** Rows run Monday to Sunday. */
const ROWS = [1, 2, 3, 4, 5, 6, 0];

/** The week's 168 UTC hours, turned to the viewer's clock (whole hours; the offset of today). */
export function localWeek(week: number[]): number[] {
  const shift = Math.round(-new Date().getTimezoneOffset() / 60);
  const local = new Array<number>(168).fill(0);
  week.forEach((count, hour) => (local[(((hour + shift) % 168) + 168) % 168] += count));
  return local;
}

const hourName = (day: number, hour: number) => `${WEEKDAYS[day]} ${String(hour).padStart(2, '0')}:00`;

/** Views by hour of the week in local time: seven rows of 24, darker for more. */
export function WeekGrid({ week }: { week: number[] }) {
  const local = localWeek(week);
  const max = Math.max(1, ...local);
  const total = local.reduce((sum, count) => sum + count, 0);
  const [picked, setPicked] = useState<number | null>(null);
  // Three clear steps of one hue, and an empty cell for no views at all.
  const level = (count: number) => (count === 0 ? 0 : Math.min(3, Math.ceil((count / max) * 3)));
  const busiest = local.indexOf(Math.max(...local));

  function onKey(event: KeyboardEvent) {
    const at = picked ?? busiest;
    const day = Math.floor(at / 24);
    const row = ROWS.indexOf(day);
    const hour = at % 24;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [row, Math.max(0, hour - 1)],
      ArrowRight: [row, Math.min(23, hour + 1)],
      ArrowUp: [Math.max(0, row - 1), hour],
      ArrowDown: [Math.min(6, row + 1), hour],
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    setPicked(picked === null ? at : ROWS[move[0]]! * 24 + move[1]);
  }

  const shown = picked ?? busiest;
  return (
    <div className="stats-chart">
      <p className="stats-readout" aria-live="polite">
        <span className="stats-reading">
          <span className="stats-reading-value mono">{num(local[shown]!)}</span>
          <span className="stats-reading-name">views</span>
        </span>
        <span className="stats-readout-when mono">
          {picked === null ? 'busiest: ' : ''}
          {hourName(Math.floor(shown / 24), shown % 24)} · {pct(local[shown]!, total)}
        </span>
      </p>
      <div
        className="stats-week"
        role="img"
        aria-label={`Views by hour of the week, your time. Busiest: ${hourName(Math.floor(busiest / 24), busiest % 24)}. Arrow keys move between hours.`}
        tabIndex={0}
        onKeyDown={onKey}
        onBlur={() => setPicked(null)}
        onPointerLeave={(event) => event.pointerType === 'mouse' && setPicked(null)}
      >
        <span />
        {Array.from({ length: 24 }, (_, hour) => (
          <span key={hour} className="stats-week-hour mono" aria-hidden="true">
            {hour % 6 === 0 ? String(hour).padStart(2, '0') : ''}
          </span>
        ))}
        {ROWS.map((day) => (
          <div key={day} className="contents">
            <span className="stats-week-day" aria-hidden="true">
              {WEEKDAYS[day]}
            </span>
            {Array.from({ length: 24 }, (_, hour) => {
              const index = day * 24 + hour;
              return (
                <span
                  key={hour}
                  className="stats-week-cell"
                  data-level={level(local[index]!)}
                  data-picked={picked === index || undefined}
                  onPointerEnter={() => setPicked(index)}
                  onPointerDown={() => setPicked(index)}
                />
              );
            })}
          </div>
        ))}
      </div>
      <p className="stats-scale" aria-hidden="true">
        <span>fewer</span>
        {[0, 1, 2, 3].map((step) => (
          <span key={step} className="stats-week-cell" data-level={step} />
        ))}
        <span>more</span>
        <span className="stats-scale-note">your time, today’s offset from UTC</span>
      </p>
    </div>
  );
}

export const weekRows = ROWS.map((day) => ({ day, name: WEEKDAYS[day]! }));

/** One whole split in two or more parts: a thin bar, then each part's name, count and share. */
export function SplitBar({ parts, label }: { parts: { name: string; value: number; tone: 'accent' | 'mute' }[]; label: string }) {
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  return (
    <div>
      <div className="stats-split" role="img" aria-label={`${label}: ${parts.map((p) => `${p.name} ${num(p.value)}, ${pct(p.value, total)}`).join('; ')}`}>
        {parts
          .filter((part) => part.value > 0)
          .map((part) => (
            <span key={part.name} data-tone={part.tone} style={{ flexGrow: part.value }} />
          ))}
      </div>
      <ul className="stats-split-legend">
        {parts.map((part) => (
          <li key={part.name}>
            <span className="stats-key stats-key-bar" data-tone={part.tone} aria-hidden="true" />
            <span className="mono stats-split-value">{num(part.value)}</span>
            <span>{part.name}</span>
            <span className="mono text-mute">{pct(part.value, total)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
