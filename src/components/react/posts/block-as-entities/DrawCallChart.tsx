import { useState } from 'react';
import { Readout, Readouts, Segmented, Widget } from '@/components/react/widget';
import { BarChart } from '@/components/react/widget/BarChart';
import { Table } from '@/components/react/widget/Table';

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
  return (
    <div className="px-5 pt-4 pb-5 sm:px-6">
      <BarChart
        label="Draw calls per frame in four captures"
        segments={['entity draw calls', 'everything else']}
        rows={captures.map((capture) => ({
          name: capture.name,
          note: `${capture.id.toLowerCase()} · ${capture.detail.toLowerCase()}`,
          values: [capture.entity, otherDraws(capture)],
        }))}
        ticks={AXIS_TICKS}
        format={formatCount}
      />
    </div>
  );
}

function TableView() {
  return (
    <div className="px-4 py-4 sm:px-6">
      <Table
        label="Draw calls per frame in four captures"
        columns={[{ name: 'capture' }, { name: 'all draws', numeric: true }, { name: 'entity', numeric: true }, { name: 'cmd lists', numeric: true }]}
        rows={captures.map((capture) => [capture.name, capture.total, capture.entity, capture.lists])}
        notes={captures.map((capture) => capture.id.toLowerCase())}
        format={formatCount}
      />
    </div>
  );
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
