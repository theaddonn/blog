/** The part of the page that is always open: the headline numbers, the days, and the top of three lists. */

import type { Stats } from '@/lib/stats/types';
import { ChartOrTable, DayChart } from './charts';
import { dayLabel, duration, num, pct } from './format';
import { className, sourceLabel } from './labels';
import { BarList, DataTable } from './tables';
import type { PostInfo } from './Stats';

interface Figure {
  label: string;
  value: string;
  /** One quiet line: the change on the range before, or what the number is of. */
  note?: string;
}

/** "+12%" from one count to the next; "new" when there was none before. */
function changeOf(now: number, before: number): string {
  if (!before) return now ? 'none before' : '';
  const change = Math.round(((now - before) / before) * 100);
  return `${change > 0 ? '+' : change < 0 ? '−' : '±'}${num(Math.abs(change))}%`;
}

/** "+4 pts" from one rate to the next. */
function pointsOf(now: number, before: number): string {
  const points = Math.round(now * 100) - Math.round(before * 100);
  return `${points > 0 ? '+' : points < 0 ? '−' : '±'}${Math.abs(points)} pts`;
}

/** The handful of numbers the page leads with: each a number, its name, and at most one quiet note. */
export function Headline({ data }: { data: Stats }) {
  const t = data.totals;
  const p = data.previous;
  const requests = t.views + t.machines;
  // Changes are only shown when there's older data to compare with, and what they're against is said once, under the row.
  const before = p.views > 0;
  const vs = (now: number, then: number) => (before ? changeOf(now, then) : undefined);
  const rate = (part: number, whole: number) => (whole ? part / whole : 0);

  const figures: Figure[] = [
    { label: 'views', value: num(t.views), note: vs(t.views, p.views) },
    { label: 'visits', value: num(t.visits), note: vs(t.visits, p.visits) },
    { label: 'visitors', value: num(t.visitors), note: vs(t.visitors, p.visitors) },
    { label: 'returning', value: pct(t.returning, t.visitors), note: `${num(t.returning)} of ${num(t.visitors)}` },
    { label: 'time on a post', value: duration(t.seconds) },
    {
      label: 'read to the end',
      value: pct(t.finished, t.postReads),
      note: before && p.postReads ? pointsOf(rate(t.finished, t.postReads), rate(p.finished, p.postReads)) : `of ${num(t.postReads)}`,
    },
    { label: 'machine fetches', value: num(t.machines), note: `${pct(t.machines, requests)} of requests` },
  ];

  return (
    <div className="stats-headline">
      <dl className="stats-figures">
        {figures.map((figure) => (
          <div key={figure.label} className="stats-figure">
            <dt>{figure.label}</dt>
            <dd className="stats-figure-value">{figure.value}</dd>
            {figure.note && <dd className="stats-figure-note mono">{figure.note}</dd>}
          </div>
        ))}
      </dl>
      {before && <p className="stats-caption">changes are against the {data.range.days} days before</p>}
    </div>
  );
}

/** Per day, with its table. */
export function Days({ data }: { data: Stats }) {
  return (
    <section className="stats-block" aria-labelledby="stats-days">
      <h2 id="stats-days" className="stats-heading">
        per day <span className="stats-heading-note">utc days</span>
      </h2>
      <ChartOrTable
        label="per day"
        chart={<DayChart days={data.days} />}
        table={
          <DataTable
            caption="Views, visits, visitors and machine fetches per day"
            rows={data.days.toReversed()}
            rowKey={(day) => day.day}
            limit={14}
            columns={[
              { key: 'day', label: 'day', render: (day) => <span className="mono">{dayLabel(day.day)}</span> },
              { key: 'views', label: 'views', num: true, render: (day) => num(day.views), sort: (day) => day.views },
              { key: 'visits', label: 'visits', num: true, render: (day) => num(day.visits), sort: (day) => day.visits },
              { key: 'visitors', label: 'visitors', num: true, render: (day) => num(day.visitors), sort: (day) => day.visitors },
              { key: 'machines', label: 'machine fetches', num: true, render: (day) => num(day.machines), sort: (day) => day.machines },
            ]}
          />
        }
      />
    </section>
  );
}

/** The top of the posts, the sources and the machines, side by side on a wide screen. */
export function Tops({ data, posts, onPick }: { data: Stats; posts: Map<string, PostInfo>; onPick: (post: string) => void }) {
  const t = data.totals;
  return (
    <div className="stats-tops">
      <section className="stats-block" aria-labelledby="stats-top-posts">
        <h2 id="stats-top-posts" className="stats-heading">
          posts <span className="stats-heading-note">pick one for its detail</span>
        </h2>
        <BarList
          caption="Posts by views"
          head={['post', 'views', 'visitors']}
          wideExtras
          total={t.postViews}
          limit={5}
          rows={data.posts.map((post) => {
            const info = posts.get(post.post);
            return {
              key: post.post,
              label: info?.title ?? post.post,
              value: post.views,
              extra: [post.visitors],
              onPick: info ? () => onPick(post.post) : undefined,
              pickLabel: info ? `${info.title}: show its detail` : undefined,
            };
          })}
        />
      </section>

      <section className="stats-block" aria-labelledby="stats-top-sources">
        <h2 id="stats-top-sources" className="stats-heading">
          how visits arrived
        </h2>
        <BarList
          caption="How visits arrived"
          head={['from', 'visits', 'visitors']}
          wideExtras
          total={t.visits}
          limit={5}
          rows={data.sources.map((row) => {
            const { name, note } = sourceLabel(row.source, row.referrer);
            return { key: `${row.source}|${row.referrer}`, label: name, note, value: row.visits, extra: [row.visitors] };
          })}
        />
      </section>

      <section className="stats-block" aria-labelledby="stats-top-machines">
        <h2 id="stats-top-machines" className="stats-heading">
          people and machines
        </h2>
        <BarList
          caption="All requests: people and machines"
          head={['who', 'requests']}
          rows={[
            { key: 'people', label: 'people', value: t.views },
            { key: 'machines', label: 'machines', value: t.machines, tone: 'mute' },
          ]}
        />
        <div className="stats-gap">
          <BarList
            caption="Machine fetches by kind of machine"
            head={['machines', 'fetches']}
            total={t.machines}
            limit={5}
            tone="mute"
            rows={data.machines.map((row) => ({ key: row.class, label: className(row.class), value: row.fetches }))}
          />
        </div>
      </section>
    </div>
  );
}
