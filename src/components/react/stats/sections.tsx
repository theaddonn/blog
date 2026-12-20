/** What sits in the folds under the overview: everything else the API answers with, one area each. */

import type { ReactNode } from 'react';
import type { Reading, Stats } from '@/lib/stats/types';
import { ChartOrTable, Histogram, localWeek, WeekGrid, weekRows } from './charts';
import { countryName, dec, duration, languageName, localDate, localTime, num, pct } from './format';
import { arrival, className, EVENT_GROUPS, kindName, sourceLabel } from './labels';
import { BarList, DataTable, Path, type BarRow } from './tables';
import type { PostInfo } from './Stats';

/** Every total, with what it counts. */
export function AllNumbers({ data }: { data: Stats }) {
  const t = data.totals;
  // With one post picked, these two follow its visitors over the whole site.
  const one = data.filter.post !== null;
  const facts: [string, string, string][] = [
    ['views', num(t.views), 'pages opened by people'],
    ['visits', num(t.visits), 'arrivals from outside the site'],
    [
      'visitors',
      num(t.visitors),
      'different people, as far as can be told: an id is a hash of network address and browser, so people on one network with identical phones can merge into one',
    ],
    [
      'returning visitors',
      `${num(t.returning)} of ${num(t.visitors)} · ${pct(t.returning, t.visitors)}`,
      `${one ? 'this post’s visitors seen on the site' : 'seen'} on two or more days. An id lasts 30 days and all ids start over on fixed 30-day boundaries, so this undercounts`,
    ],
    [one ? 'opened another page of the site too' : 'opened more than one different page', `${num(t.multi)} · ${pct(t.multi, t.visitors)}`, 'of visitors'],
    ['views per visitor', dec(t.visitors ? t.views / t.visitors : 0), 'on average'],
    ['post views', num(t.postViews), 'views of posts, not other pages'],
    ['time on a post', duration(t.seconds), 'average, of views that stayed at all'],
    ['readings', num(t.postReads), 'post views that began a reading: not a reload or a step back'],
    ['median time', duration(t.median), `the middle reading: half stayed longer. A few long stays pull the mean up, not this; the mean of the same readings is ${duration(t.mean)}`],
    ['depth', `${Math.round(t.depth)}%`, 'average furthest point of the text, over readings'],
    ['read to the end', `${num(t.finished)} · ${pct(t.finished, t.postReads)}`, 'of readings'],
    [
      'read through',
      t.through === null ? '–' : `${num(t.through)} · ${pct(t.through, t.sized)}`,
      'of readings: reached the end, having spent at least half the post’s reading time in its text',
    ],
    ['left within 10 s', `${num(t.glances)} · ${pct(t.glances, t.postReads)}`, 'of readings'],
    ['reading time', duration(t.secondsTotal), 'all of it added up'],
    ['machine fetches', num(t.machines), 'crawlers, previews, feed readers, tools'],
    ['missing pages', num(t.missing), 'requests for pages that don’t exist'],
  ];
  return (
    <dl className="stats-numbers">
      {facts.map(([label, value, note]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd className="stats-numbers-value mono">{value}</dd>
          <dd className="stats-numbers-note">{note}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Every post with every column. Picking a row's title shows that post's detail. */
export function PostsTable({ data, posts, onPick }: { data: Stats; posts: Map<string, PostInfo>; onPick: (post: string) => void }) {
  type Row = Stats['posts'][number];
  const count = (key: keyof Row, label: string, hint?: string) => ({
    key,
    label,
    hint,
    num: true,
    render: (row: Row) => num(row[key] as number),
    sort: (row: Row) => row[key] as number,
  });
  const share = (part: (row: Row) => number | null, whole: (row: Row) => number) => ({
    num: true,
    // A post whose length isn't known sorts last and shows a dash.
    sort: (row: Row) => (part(row) === null ? -1 : whole(row) ? part(row)! / whole(row) : 0),
    render: (row: Row) => (part(row) === null ? '–' : pct(part(row)!, whole(row))),
  });

  return (
    <DataTable
      caption="Every post, every column"
      rows={data.posts}
      rowKey={(row) => row.post}
      initialSort="views"
      limit={50}
      columns={[
        {
          key: 'post',
          label: 'post',
          sticky: true,
          sort: (row) => posts.get(row.post)?.title ?? row.post,
          render: (row) => {
            const info = posts.get(row.post);
            return info ? (
              <button type="button" className="stats-pick" onClick={() => onPick(row.post)}>
                {info.title}
              </button>
            ) : (
              row.post
            );
          },
        },
        count('views', 'views'),
        count('visitors', 'visitors'),
        count('entries', 'entries', 'arrivals from outside that landed on this post'),
        {
          key: 'seconds',
          label: 'avg time',
          hint: 'average time on the post, of the views that stayed at all',
          num: true,
          sort: (row) => row.seconds,
          render: (row) => duration(row.seconds),
        },
        {
          key: 'median',
          label: 'median',
          hint: 'the middle reading’s time: half stayed longer',
          num: true,
          sort: (row) => row.median,
          render: (row) => duration(row.median),
        },
        {
          key: 'takes',
          label: 'takes',
          hint: 'how long the post takes to read',
          num: true,
          sort: (row) => row.toRead ?? -1,
          render: (row) => (row.toRead === null ? '–' : `${posts.get(row.post)?.minutes ?? Math.max(1, Math.round(row.toRead / 60))} min`),
        },
        { key: 'depth', label: 'depth', num: true, sort: (row) => row.depth, render: (row) => `${Math.round(row.depth)}%` },
        count('reads', 'readings', 'views that began a reading: not a reload or a step back'),
        { key: 'finished', label: 'finished', hint: 'of readings: reached the end of the text', ...share((row) => row.finished, (row) => row.reads) },
        {
          key: 'through',
          label: 'read through',
          hint: 'of readings: reached the end, having spent at least half the post’s reading time in its text',
          ...share((row) => row.through, (row) => row.reads),
        },
        { key: 'glances', label: 'left in 10 s', hint: 'of readings', ...share((row) => row.glances, (row) => row.reads) },
        count('onward', 'went on', 'times someone went from the post to another page of the site'),
        { key: 'phone', label: 'on phones', hint: 'of views', ...share((row) => row.phone, (row) => row.views) },
        count('shares', 'shares'),
        count('out', 'links out', 'links followed out of the post'),
        count('copies', 'copies'),
        count('score', 'score'),
        count('comments', 'comments'),
        count('counter', 'counter', 'the public view count, since counting began'),
        count('previews', 'previews', 'link previews in chats and social sites'),
        count('ai', 'ai'),
        count('search', 'search'),
        count('markdown', 'markdown', 'Markdown copies fetched'),
      ]}
    />
  );
}

/** Who the people were, as far as their browsers say. */
export function Audience({ data }: { data: Stats }) {
  const total = data.totals.views;
  const rows = (list: Stats['countries'], name: (label: string) => { label: string; note?: string } = (label) => ({ label })): BarRow[] =>
    list.map((row) => ({ key: row.label, ...name(row.label), value: row.views, extra: [row.visitors] }));
  // A state or province, under its own name where there is one: the code beside it says which country.
  const regions: BarRow[] = data.regions.map((row) => {
    const code = `${row.country}-${row.region}`;
    return { key: code, label: row.name ?? code, note: row.name ? code : undefined, value: row.views, extra: [row.visitors] };
  });
  // A list's shares are of all the views, unless it says what else they are of.
  const lists: [title: string, one: string, rows: BarRow[], of?: { total: number; note: string }][] = [
    ['countries', 'country', rows(data.countries, (code) => ({ label: countryName(code), note: code }))],
    // Not every view has a region (none did before 2026-12-20), so these are shares of the ones that do.
    ['regions', 'region', regions, { total: data.totals.placed, note: `known for ${num(data.totals.placed)} of ${num(total)} views` }],
    ['devices', 'device', rows(data.devices)],
    ['systems', 'system', rows(data.os)],
    ['browsers', 'browser', rows(data.browsers)],
    ['screen widths', 'width', rows(data.widths)],
    ['theme', 'theme', rows(data.themes)],
    ['languages', 'language', rows(data.languages, (code) => ({ label: languageName(code), note: code }))],
  ];
  return (
    <div className="stats-columns">
      {lists.map(([title, one, list, of]) => (
        <section key={title} className="stats-block" aria-label={title}>
          <h3 className="stats-subheading">
            {title}
            {of && <> <span className="stats-heading-note">{of.note}</span></>}
          </h3>
          <BarList caption={title} head={[one, 'views', 'visitors']} rows={list} total={of?.total ?? total} wideExtras />
        </section>
      ))}
    </div>
  );
}

/** How one group's readings went: a device, a way of arriving. */
function ReadingTable({ caption, first, rows }: { caption: string; first: string; rows: (Reading & { name: ReactNode })[] }) {
  const share = (part: (row: Reading) => number | null, whole: (row: Reading) => number = (row) => row.reads) => ({
    num: true,
    sort: (row: Reading) => (part(row) === null ? -1 : whole(row) ? part(row)! / whole(row) : 0),
    render: (row: Reading) => (part(row) === null ? '–' : pct(part(row)!, whole(row))),
  });
  return (
    <DataTable
      caption={caption}
      rows={rows}
      rowKey={(row) => row.label}
      initialSort="reads"
      columns={[
        // Kept in place and given its room: the numbers scroll past it on a phone rather than squeeze it.
        { key: 'label', label: first, sticky: true, render: (row) => row.name },
        { key: 'reads', label: 'readings', num: true, render: (row) => num(row.reads), sort: (row) => row.reads },
        { key: 'median', label: 'median', hint: 'the middle reading’s time', num: true, render: (row) => duration(row.median), sort: (row) => row.median },
        { key: 'finished', label: 'finished', hint: 'reached the end of the text', wide: true, ...share((row) => row.finished) },
        { key: 'through', label: 'read through', hint: 'reached the end, having spent at least half the post’s reading time in its text', ...share((row) => row.through, (row) => row.sized) },
        { key: 'glances', label: 'left in 10 s', wide: true, ...share((row) => row.glances) },
      ]}
    />
  );
}

/** How long post views lasted, how they went by device and by source, and when in the week people read. */
export function Engagement({ data }: { data: Stats }) {
  const local = localWeek(data.week);
  return (
    <div className="stats-pair">
      <section className="stats-block" aria-labelledby="stats-read-devices">
        <h3 id="stats-read-devices" className="stats-subheading">
          reading by device <span className="stats-heading-note">of readings of posts</span>
        </h3>
        <ReadingTable caption="How posts were read, by device" first="device" rows={data.reading.devices.map((row) => ({ ...row, name: row.label }))} />
      </section>
      <section className="stats-block" aria-labelledby="stats-read-sources">
        <h3 id="stats-read-sources" className="stats-subheading">
          reading by source <span className="stats-heading-note">readings that began a visit</span>
        </h3>
        <ReadingTable
          caption="How posts were read, by how the visit arrived"
          first="from"
          rows={data.reading.sources.map((row) => {
            const { name, note } = sourceLabel(row.source, row.referrer);
            return {
              ...row,
              name: (
                <>
                  {name} <span className="stats-note mono">{note}</span>
                </>
              ),
            };
          })}
        />
      </section>
      <section className="stats-block" aria-labelledby="stats-durations">
        <h3 id="stats-durations" className="stats-subheading">
          how long post views lasted
        </h3>
        <ChartOrTable
          label="how long post views lasted"
          chart={<Histogram buckets={data.durations} />}
          table={
            <BarList caption="How long post views lasted" head={['how long', 'views']} limit={10} rows={data.durations.map((b) => ({ key: b.label, label: b.label, value: b.views }))} />
          }
        />
      </section>
      <section className="stats-block" aria-labelledby="stats-week">
        <h3 id="stats-week" className="stats-subheading">
          when <span className="stats-heading-note">views by hour of the week</span>
        </h3>
        <ChartOrTable
          label="views by hour of the week"
          chart={<WeekGrid week={data.week} />}
          table={
            <div className="stats-scroll" tabIndex={0} role="region" aria-label="Views by hour of the week, your time">
              <table className="stats-table stats-table-tight">
                <thead>
                  <tr>
                    <th scope="col">day</th>
                    {Array.from({ length: 24 }, (_, hour) => (
                      <th key={hour} scope="col" className="num mono">
                        {String(hour).padStart(2, '0')}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {weekRows.map(({ day, name }) => (
                    <tr key={day}>
                      <th scope="row">{name}</th>
                      {Array.from({ length: 24 }, (_, hour) => (
                        <td key={hour} className="num mono">
                          {num(local[day * 24 + hour]!)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          }
        />
      </section>
    </div>
  );
}

/** What people did on the pages, grouped by kind, with the details each kind keeps. */
export function Interactions({ data }: { data: Stats }) {
  const named = new Set(EVENT_GROUPS.map((group) => group.name));
  const others = [...new Set(data.events.map((event) => event.name))].filter((name) => !named.has(name));
  const groups = [...EVENT_GROUPS, ...others.map((name) => ({ name, title: name, detail: 'detail' }))]
    .map((group) => ({ ...group, rows: data.events.filter((event) => event.name === group.name) }))
    .filter((group) => group.rows.length > 0);

  if (groups.length === 0) return <p className="stats-none">nothing yet</p>;
  return (
    <div className="stats-columns">
      {groups.map((group) => {
        const total = group.rows.reduce((sum, row) => sum + row.count, 0);
        return (
          <section key={group.name} className="stats-block" aria-label={group.title}>
            <h3 className="stats-subheading">
              {group.title} <span className="stats-heading-note mono">{num(total)}</span>
            </h3>
            <BarList
              caption={group.title}
              head={[group.detail, 'times']}
              rows={group.rows.map((row, index) => ({
                key: `${row.detail}|${index}`,
                // Free text from the page; shown as text, never as a link.
                label: <span className="stats-free">{row.detail || '(none)'}</span>,
                value: row.count,
              }))}
            />
          </section>
        );
      })}
    </div>
  );
}

const path = (value: string) => <Path value={value} />;

/** Every page, and how people moved from one to the next. */
export function Paths({ data }: { data: Stats }) {
  const moves = data.flows.reduce((sum, flow) => sum + flow.count, 0);
  return (
    <div className="stats-stack">
      <section className="stats-block" aria-labelledby="stats-pages">
        <h3 id="stats-pages" className="stats-subheading">
          pages
        </h3>
        <DataTable
          caption="Every page"
          rows={data.pages}
          rowKey={(row) => row.path}
          initialSort="views"
          columns={[
            { key: 'path', label: 'path', wrap: true, render: (row) => path(row.path), sort: (row) => row.path },
            { key: 'views', label: 'views', num: true, render: (row) => num(row.views), sort: (row) => row.views },
            { key: 'share', label: 'share', num: true, wide: true, render: (row) => pct(row.views, data.totals.views) },
            { key: 'visitors', label: 'visitors', num: true, wide: true, render: (row) => num(row.visitors), sort: (row) => row.visitors },
            { key: 'entries', label: 'entries', num: true, wide: true, render: (row) => num(row.entries), sort: (row) => row.entries },
            { key: 'seconds', label: 'avg time', num: true, render: (row) => duration(row.seconds), sort: (row) => row.seconds },
          ]}
        />
      </section>
      <section className="stats-block" aria-labelledby="stats-flows">
        <h3 id="stats-flows" className="stats-subheading">
          page to page
        </h3>
        <DataTable
          caption="From one page to the next, inside the site"
          rows={data.flows}
          rowKey={(row) => `${row.from}→${row.to}`}
          initialSort="count"
          columns={[
            {
              key: 'from',
              label: 'from, then to',
              wrap: true,
              sort: (row) => row.from,
              // One cell, two lines: two path columns side by side leave neither room on a phone.
              render: (row) => (
                <span className="stats-move">
                  {path(row.from)}
                  <span>
                    <span className="text-mute" aria-label="to">→ </span>
                    {path(row.to)}
                  </span>
                </span>
              ),
            },
            { key: 'count', label: 'times', num: true, render: (row) => num(row.count), sort: (row) => row.count },
            { key: 'share', label: 'share', num: true, render: (row) => pct(row.count, moves) },
          ]}
        />
      </section>
    </div>
  );
}

/** Each kind of machine with the names inside it, and what they fetched. */
export function Machines({ data }: { data: Stats }) {
  const total = data.totals.machines;
  // One scale for every group, so the biggest name anywhere is the one full bar.
  const largest = Math.max(1, ...data.machines.flatMap((group) => group.agents.map((agent) => agent.fetches)));
  return (
    <div className="stats-pair">
      <section className="stats-block" aria-labelledby="stats-classes">
        <h3 id="stats-classes" className="stats-subheading">
          who <span className="stats-heading-note">share of machine fetches</span>
        </h3>
        <div className="stats-stack-tight">
          {data.machines.map((group) => (
            <div key={group.class}>
              <h4 className="stats-subheading">
                {className(group.class)}
                <span className="stats-heading-note mono">
                  {num(group.fetches)} · {pct(group.fetches, total)}
                </span>
              </h4>
              <BarList
                caption={className(group.class)}
                head={['name', 'fetches']}
                bare
                max={largest}
                tone="mute"
                total={total}
                limit={8}
                rows={group.agents.map((agent) => ({ key: agent.agent, label: agent.agent, value: agent.fetches }))}
              />
            </div>
          ))}
        </div>
      </section>
      <section className="stats-block" aria-labelledby="stats-kinds">
        <h3 id="stats-kinds" className="stats-subheading">
          what they fetched
        </h3>
        <BarList
          caption="What machines fetched"
          head={['what', 'fetches']}
          tone="mute"
          total={total}
          rows={data.kinds.map((kind) => ({ key: kind.kind, label: kindName(kind.kind), value: kind.fetches }))}
        />
      </section>
    </div>
  );
}

/** Requests for pages that don't exist: broken links in, and scanners. */
export function Missing({ data }: { data: Stats }) {
  const total = data.missing.reduce((sum, row) => sum + row.count, 0);
  return (
    <DataTable
      caption="Requests for pages that don't exist"
      rows={data.missing}
      rowKey={(row) => row.path}
      initialSort="count"
      columns={[
        { key: 'path', label: 'path', wrap: true, render: (row) => path(row.path), sort: (row) => row.path },
        { key: 'count', label: 'requests', num: true, render: (row) => num(row.count), sort: (row) => row.count },
        { key: 'share', label: 'share', num: true, wide: true, render: (row) => pct(row.count, total) },
        { key: 'people', label: 'by people', num: true, render: (row) => num(row.people), sort: (row) => row.people },
      ]}
    />
  );
}

/** Who liked a post, by account name. Thumbs up only, and only those made with an account have a name. */
export function Likes({ data, posts }: { data: Stats; posts: Map<string, PostInfo> }) {
  const likes = data.likes ?? [];
  const title = (slug: string) => posts.get(slug)?.title ?? slug;
  const rows = likes.flatMap((entry) => entry.people.map((person) => ({ ...person, post: entry.post })));
  const all = likes.reduce((sum, entry) => sum + entry.likes, 0);
  const unnamed = likes.filter((entry) => entry.unnamed > 0);
  if (all === 0) return <p className="stats-none">nothing yet</p>;
  return (
    <div className="stats-block">
      <p className="stats-note-line mb-4">
        {num(all)} {all === 1 ? 'like' : 'likes'} since counting began, {num(rows.length)} of them by a signed-in account. Who voted a post down is not listed.
      </p>
      {rows.length > 0 && (
        <DataTable
          caption="Who liked a post"
          rows={rows}
          rowKey={(row, index) => `${row.post}|${row.name}|${index}`}
          limit={25}
          initialSort="day"
          rowClass={(row) => (row.own ? 'stats-own' : undefined)}
          columns={[
            {
              key: 'name',
              label: 'who',
              sticky: true,
              sort: (row) => row.name.toLowerCase(),
              render: (row) => (
                <>
                  {row.name} <span className="stats-note mono">{row.via}</span>
                  {row.own ? <span className="stats-you"> · you</span> : null}
                </>
              ),
            },
            { key: 'post', label: 'post', wrap: true, sort: (row) => title(row.post).toLowerCase(), render: (row) => title(row.post) },
            { key: 'day', label: 'day', hint: 'the day the vote was made, UTC', sort: (row) => row.day, render: (row) => <span className="mono">{row.day}</span> },
          ]}
        />
      )}
      {unnamed.length > 0 && (
        <p className="stats-note-line mt-4">
          Without an account, so without a name: {unnamed.map((entry) => `${title(entry.post)} ${num(entry.unnamed)}`).join(', ')}.
        </p>
      )}
    </div>
  );
}

type Hit = Stats['recent'][number];

function who(row: Hit): string {
  if (row.class !== 'person') return [className(row.class), row.agent].filter(Boolean).join(' · ');
  const parts = [row.device, row.os, row.browser, row.country && row.region ? `${row.country}-${row.region}` : row.country].filter(Boolean);
  // A person fetching the feed or a Markdown copy: no browser to describe.
  return parts.length ? parts.join(' · ') : row.agent ? `person · ${row.agent}` : 'person';
}

/** The latest requests, newest first. */
export function Recent({ data }: { data: Stats }) {
  const today = localDate(Date.now());
  return (
    <DataTable
      caption="The latest requests"
      rows={data.recent}
      rowKey={(row, index) => `${row.at}|${index}`}
      limit={25}
      rowClass={(row) => (row.own ? 'stats-own' : row.class !== 'person' ? 'stats-machine' : undefined)}
      columns={[
        {
          key: 'at',
          label: 'when',
          num: false,
          render: (row) => (
            <span className="mono">
              {localDate(row.at) === today ? '' : `${localDate(row.at).slice(5)} `}
              {localTime(row.at)}
            </span>
          ),
        },
        {
          key: 'path',
          label: 'what, who, and how they came',
          wrap: true,
          // One text column, like a line in a log: the path, and under it who fetched it and how they came.
          render: (row) => {
            const how = arrival(row);
            return (
              <>
                {path(row.path)}
                {row.kind !== 'page' && <span className="stats-note"> {kindName(row.kind)}</span>}
                <span className="stats-sub">
                  {who(row)}
                  {how && ` · ${how}`}
                  {row.own ? <span className="stats-you"> · you</span> : null}
                </span>
              </>
            );
          },
        },
        { key: 'seconds', label: 'time', num: true, render: (row) => (row.class === 'person' && row.kind === 'page' ? duration(row.seconds) : '') },
        { key: 'depth', label: 'depth', num: true, wide: true, render: (row) => (row.class === 'person' && row.kind === 'page' ? `${Math.round(row.depth)}%` : '') },
      ]}
    />
  );
}
