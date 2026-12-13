import { useState, type CSSProperties } from 'react';
import { Readout, Readouts, Segmented, SERIES_COLORS, Widget } from '@/components/react/widget';

interface Capture {
  id: string;
  name: string;
  detail: string;
  /** Draw calls in the whole frame. */
  total: number;
  /** Draw calls for entities, part of `total`. */
  entity: number;
  /** Command lists for entities. */
  lists: number;
}

// RenderDoc captures, one frame each.
const captures: Capture[] = [
  { id: 'Sample 1', name: 'Main menu', detail: 'No world loaded', total: 53, entity: 0, lists: 0 },
  { id: 'Sample 2', name: '12 vanilla villagers', detail: 'A normal world, for scale', total: 886, entity: 72, lists: 1 },
  { id: 'Sample 3', name: '3 block entities, part_visibility', detail: 'One mega-geometry, unused slots hidden', total: 19750, entity: 18624, lists: 37 },
  { id: 'Sample 4', name: '3 block entities, fixed', detail: 'One small geometry per used slot', total: 1729, entity: 768, lists: 2 },
];
/** The two captures the post compares. */
const [broken, fixed] = [captures[2]!, captures[3]!];

const otherDraws = (capture: Capture) => capture.total - capture.entity;

const AXIS_TICKS = [0, 5000, 10000, 15000, 20000];
const AXIS_MAX = AXIS_TICKS.at(-1)!;
// Better to fail the build than to quietly draw a bar off the end of the axis.
if (Math.max(...captures.map((c) => c.total)) > AXIS_MAX) {
  throw new Error('DrawCallChart: extend AXIS_TICKS to cover the largest capture.');
}
/** A position along the axis, as a CSS width or left. */
const along = (value: number) => `${(value / AXIS_MAX) * 100}%`;
const tickLabel = (tick: number) => (tick === 0 ? '0' : `${tick / 1000}k`);

const formatCount = new Intl.NumberFormat('en-GB').format;

const VIEWS = ['chart', 'table'] as const;
type View = (typeof VIEWS)[number];

export default function DrawCallChart() {
  const [view, setView] = useState<View>('chart');

  return (
    <Widget
      title="Draw calls per frame"
      subtitle="Four RenderDoc captures, same scene & camera for samples 3 & 4."
      actions={<Segmented label="View" options={VIEWS} value={view} onChange={setView} />}
      caption="The fixed version still spends 256 draw calls per render entity, one for each visible block. A villager needs about 6."
    >
      {view === 'chart' ? <ChartView /> : <TableView />}

      <Readouts>
        <Improvement label="entity draw calls" from={broken.entity} to={fixed.entity} />
        <Improvement label="entity command lists" from={broken.lists} to={fixed.lists} />
      </Readouts>
    </Widget>
  );
}

function ChartView() {
  // A series colour, not the post's area colour: here it means "entity draw calls", not an area.
  return (
    <div className="px-5 pt-4 pb-5 sm:px-6" style={{ '--series': SERIES_COLORS[0] } as CSSProperties}>
      <Legend />
      <BarChart />
    </div>
  );
}

function Legend() {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-body">
      <LegendKey className="bg-(--series)">entity draw calls</LegendKey>
      <LegendKey className="bg-line-strong">everything else</LegendKey>
    </div>
  );
}

function LegendKey({ className, children }: { className: string; children: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className={`size-2.5 ${className}`} /> {children}
    </span>
  );
}

/*
 * The bars share one track with the gridlines and the axis below them. On
 * wide screens the labels take a 12.5rem column plus a 1rem gap, so the
 * track starts 13.5rem in; it always stops 3.5rem (right-14) short of the
 * edge to leave room for the number after the longest bar. On phones the labels sit above the
 * bars, so the gridlines and axis would run through them; there the number after each bar is enough.
 */
function BarChart() {
  return (
    <div className="relative">
      <div className="pointer-events-none absolute inset-y-0 right-14 left-[13.5rem] max-sm:hidden" aria-hidden="true">
        {AXIS_TICKS.map((tick) => (
          <span key={tick} className="absolute inset-y-0 w-px bg-line" style={{ left: along(tick) }} />
        ))}
      </div>

      <div className="relative grid gap-1">
        {captures.map((capture) => (
          <BarRow key={capture.id} capture={capture} />
        ))}
      </div>

      <div className="relative mt-1 ml-[13.5rem] h-5 pr-14 max-sm:hidden" aria-hidden="true">
        <div className="relative h-full">
          {AXIS_TICKS.map((tick) => (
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
  );
}

function BarRow({ capture }: { capture: Capture }) {
  const hasOther = otherDraws(capture) > 0;
  return (
    <div
      role="img"
      aria-label={`${capture.id}, ${capture.name}: ${formatCount(capture.total)} draw calls, ${formatCount(capture.entity)} of them for entities`}
      className="grid items-center gap-x-4 gap-y-1.5 py-2 sm:grid-cols-[12.5rem_1fr]"
    >
      <span className="min-w-0">
        <span className="block truncate text-sm leading-tight font-medium text-ink">{capture.name}</span>
        <span className="block text-xs text-mute">
          {capture.id.toLowerCase()} · {capture.detail.toLowerCase()}
        </span>
      </span>
      <span className="flex items-center pr-14">
        <span className="flex h-4.5 min-w-0 grow items-stretch gap-0.5">
          {capture.entity > 0 && <BarSegment value={capture.entity} className="bg-(--series)" roundedEnd={!hasOther} />}
          <BarSegment value={otherDraws(capture)} className="bg-line-strong" roundedEnd />
          <span className="ml-2 self-center font-mono text-2xs whitespace-nowrap text-ink tabular-nums">
            {formatCount(capture.total)}
          </span>
        </span>
      </span>
    </div>
  );
}

/** One part of a bar. The last part gets the rounded end. */
function BarSegment({ value, className, roundedEnd }: { value: number; className: string; roundedEnd: boolean }) {
  return (
    <span
      className={`${className} ${roundedEnd ? 'rounded-r-[3px]' : ''}`}
      // Even a tiny count gets a visible sliver.
      style={{ width: along(value), minWidth: 2 }}
    />
  );
}

function TableView() {
  return (
    <div className="overflow-x-auto px-4 py-4 sm:px-6">
      {/* Headings may take two lines on a phone, so the four columns fit without scrolling. */}
      <table className="[&_th]:align-bottom max-sm:[&_th]:whitespace-normal">
        <thead>
          <tr>
            <th>capture</th>
            <th className="text-right!">all draws</th>
            <th className="text-right!">entity</th>
            <th className="text-right!">cmd lists</th>
          </tr>
        </thead>
        <tbody>
          {captures.map((capture) => (
            <tr key={capture.id}>
              <td>
                <span className="font-medium text-ink">{capture.name}</span>
                <span className="block text-xs text-mute">{capture.id.toLowerCase()}</span>
              </td>
              <NumberCell value={formatCount(capture.total)} />
              <NumberCell value={formatCount(capture.entity)} />
              <NumberCell value={capture.lists} />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function NumberCell({ value }: { value: string | number }) {
  return <td className="text-right font-mono tabular-nums">{value}</td>;
}

/** A before and after, with how much was saved, as one of the kit's readouts. */
function Improvement({ label, from, to }: { label: string; from: number; to: number }) {
  const saved = ((1 - to / from) * 100).toFixed(1);
  return (
    <Readout
      label={`${label}, ${saved}% fewer`}
      value={
        <>
          <span className="text-mute">{formatCount(from)}</span> <span className="text-lg text-mute">→</span> {formatCount(to)}
        </>
      }
    />
  );
}
