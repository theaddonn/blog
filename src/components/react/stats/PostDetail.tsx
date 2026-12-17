/** One post picked: how far its readers got, where in it they spent their time, and links to share it with. */

import { useState } from 'react';
import { notice } from '@/lib/notice';
import type { Stats } from '@/lib/stats/types';
import { ChartOrTable, ReachChart } from './charts';
import { duration, num, pct } from './format';
import { SHARE_TAGS } from './labels';
import { BarList, DataTable } from './tables';
import type { PostInfo } from './Stats';

const TAG = /^[a-z0-9._-]{1,40}$/;

interface Props {
  data: Stats;
  post: PostInfo;
  /** The site's address, for the links handed out (src/pages/stats.astro). */
  origin: string;
}

export function PostDetail({ data, post, origin }: Props) {
  const row = data.posts.find((p) => p.post === post.id);
  const views = row?.views ?? data.totals.postViews;
  const detail = data.detail;
  // Readings (not reloads or steps back) are what finishing and the reach curve are counted over.
  const readings = detail?.reached[0] ?? row?.reads ?? 0;

  return (
    <div className="stats-detail">
      {row && (
        <p className="stats-facts mono">
          <span>{num(views)} views</span>
          <span>{duration(row.seconds)} on average</span>
          <span>{pct(row.seconds, post.minutes * 60)} of its {post.minutes} min reading time</span>
          <span>{pct(row.finished, row.reads)} of {num(row.reads)} readings to the end</span>
          <span>{pct(row.glances, row.reads)} left within 10 s</span>
        </p>
      )}

      <div className="stats-pair">
        <section className="stats-block" aria-labelledby="stats-reach">
          <h3 id="stats-reach" className="stats-subheading">
            how far readers got <span className="stats-heading-note">share of its readings</span>
          </h3>
          {detail && readings > 0 ? (
            <ChartOrTable
              label="how far readers got"
              chart={<ReachChart reached={detail.reached} />}
              table={
                <DataTable
                  caption="Readings that got at least this far into the text"
                  rows={detail.reached.map((count, index) => ({ at: index * 10, count }))}
                  rowKey={(point) => String(point.at)}
                  limit={11}
                  columns={[
                    { key: 'at', label: 'at least', render: (point) => <span className="mono">{point.at}% of the text</span> },
                    { key: 'count', label: 'readings', num: true, render: (point) => num(point.count) },
                    { key: 'share', label: 'share', num: true, render: (point) => pct(point.count, readings) },
                  ]}
                />
              }
            />
          ) : (
            <p className="stats-none">nobody has read it in this range</p>
          )}
        </section>

        <section className="stats-block" aria-labelledby="stats-sections">
          <h3 id="stats-sections" className="stats-subheading">
            time per section <span className="stats-heading-note">in the post’s order</span>
          </h3>
          <Sections data={data} post={post} views={views} />
        </section>
      </div>

      <section className="stats-block" aria-labelledby="stats-share">
        <h3 id="stats-share" className="stats-subheading">
          links to share
        </h3>
        <ShareLinks post={post} origin={origin} />
      </section>
    </div>
  );
}

/** Every heading in the post's order, with the views that spent time under it. */
function Sections({ data, post, views }: { data: Stats; post: PostInfo; views: number }) {
  const seen = new Map((data.detail?.sections ?? []).map((section) => [section.id, section]));
  const known = [{ slug: '_intro', text: 'before the first heading' }, ...post.headings];
  const rows = [
    ...known.map((heading) => ({ id: heading.slug, title: heading.text, raw: false, ...(seen.get(heading.slug) ?? { views: 0, seconds: 0 }) })),
    // Ids the post no longer has (a renamed heading) go last, under the id they were counted by.
    ...[...seen.values()].filter((s) => !known.some((h) => h.slug === s.id)).map((s) => ({ ...s, title: s.id, raw: true })),
  ];

  return (
    <BarList
      caption="Views that spent time in each section, and their average time there"
      head={['section', 'views', 'avg time']}
      total={views}
      limit={20}
      rows={rows.map((row) => ({
        key: row.id,
        label: row.title,
        note: row.raw ? 'no longer in the post' : undefined,
        quiet: row.views === 0,
        value: row.views,
        extra: [row.views ? duration(row.seconds) : '–'],
      }))}
    />
  );
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    notice('link copied');
  } catch {
    notice('couldn’t copy the link');
  }
}

/** Links to the post with a tag on, so a visit from where it was posted shows up under its name. */
function ShareLinks({ post, origin }: { post: PostInfo; origin: string }) {
  const [custom, setCustom] = useState('');
  const link = (tag: string) => `${origin}/writing/${post.id}/?s=${tag}`;
  const valid = TAG.test(custom);

  return (
    <div>
      <p className="stats-note-line">
        Each link opens the post as usual; the tag after <span className="mono">?s=</span> shows up under how visits arrived.
      </p>
      <ul className="stats-share">
        {SHARE_TAGS.map(({ tag, name }) => (
          <li key={tag}>
            <button type="button" className="btn btn-quiet" onClick={() => copy(link(tag))} aria-label={`copy the link for ${name}`}>
              {name.toLowerCase()}
            </button>
          </li>
        ))}
      </ul>
      <form
        className="stats-custom"
        onSubmit={(event) => {
          event.preventDefault();
          if (valid) void copy(link(custom));
        }}
      >
        <label htmlFor="stats-tag">your own tag</label>
        <input
          id="stats-tag"
          className="mono"
          value={custom}
          maxLength={40}
          spellCheck={false}
          autoCapitalize="none"
          placeholder="newsletter"
          aria-describedby="stats-tag-rule"
          aria-invalid={custom !== '' && !valid}
          onChange={(event) => setCustom(event.target.value.toLowerCase())}
        />
        <button type="submit" className="btn btn-quiet" disabled={!valid}>
          copy
        </button>
        <p id="stats-tag-rule" className="stats-tag-rule mono" data-bad={(custom !== '' && !valid) || undefined}>
          {valid ? link(custom) : 'a–z, 0–9, . _ - · up to 40'}
        </p>
      </form>
    </div>
  );
}
