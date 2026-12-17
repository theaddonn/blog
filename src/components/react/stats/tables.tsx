/**
 * The two shapes most of the page is drawn with: a list of rows each with a thin bar for its share
 * (a breakdown), and a plain sortable table (posts, paths, the log). Both are real tables, so they
 * read the same to a screen reader as they look, and both show their first rows with "show all".
 */

import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { num, pct } from './format';

/** The first rows of a long list, and the button that shows the rest. */
function useLimit(total: number, limit: number) {
  const [all, setAll] = useState(false);
  const shown = all ? total : Math.min(total, limit);
  const more =
    total > limit ? (
      <button type="button" className="sort-btn stats-more" aria-expanded={all} onClick={() => setAll(!all)}>
        {all ? 'show fewer' : `show all ${num(total)}`}
      </button>
    ) : null;
  return { shown, more };
}

export interface BarRow {
  key: string;
  label: ReactNode;
  /** Small print after the label: a code, a host. */
  note?: string;
  /** The count the bar and the percentage are of. */
  value: number;
  /** Other values, shown after the count; numbers are formatted, text is shown as it is. */
  extra?: (number | string)[];
  /** Nothing counted: the row stays (so a list keeps its order) but is set quietly. */
  quiet?: boolean;
  /** A row of machines among people's rows draws its bar in grey. */
  tone?: 'accent' | 'mute';
  /** Marks a row the reader can act on (a post that can be picked). */
  onPick?: () => void;
  pickLabel?: string;
}

interface BarListProps {
  rows: BarRow[];
  /** What the table is, for screen readers. */
  caption: string;
  /** Column names: the label's, the count's, then one per extra. The share comes last. */
  head: [string, string, ...string[]];
  /** The whole the percentages are of; the sum of the rows when left out. */
  total?: number;
  limit?: number;
  /** Column names for screen readers only, where the heading above already says them. */
  bare?: boolean;
  /** Machines are drawn in grey, people in the accent. */
  tone?: 'accent' | 'mute';
  /** The value a full bar stands for, when several lists are compared; the list's largest by default. */
  max?: number;
  /** The extra columns are left out on a phone, where they'd squeeze the label (a visitors count beside views). */
  wideExtras?: boolean;
}

/** A breakdown: label, a bar for its share, the count, and its percentage of the whole. */
export function BarList({ rows, caption, head, total, limit = 6, tone = 'accent', bare = false, max: shared, wideExtras = false }: BarListProps) {
  const whole = total ?? rows.reduce((sum, row) => sum + row.value, 0);
  const max = Math.max(1, shared ?? 0, ...rows.map((row) => row.value));
  // A lone row's bar would always be full and say nothing; its share is in the number.
  const bars = rows.length > 1 || shared !== undefined;
  const { shown, more } = useLimit(rows.length, limit);
  const [labelHead, valueHead, ...extraHeads] = head;

  if (rows.length === 0) return <p className="stats-none">nothing yet</p>;

  return (
    <div>
      <table className="stats-list" data-tone={tone} data-bare={bare || undefined}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {/* The heading above already names the rows; the word is for screen readers. */}
            <th scope="col">
              <span className="sr-only">{labelHead}</span>
            </th>
            <th scope="col" className="num">
              {valueHead}
            </th>
            {extraHeads.map((name) => (
              <th scope="col" key={name} className={wideExtras ? 'num wide' : 'num'}>
                {name}
              </th>
            ))}
            <th scope="col" className="num">
              share
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, shown).map((row) => (
            <tr key={row.key} className={row.quiet ? 'stats-quiet' : undefined} data-tone={row.tone}>
              <th scope="row">
                <span className="stats-list-label">
                  {row.onPick ? (
                    <button type="button" className="stats-pick" onClick={row.onPick} aria-label={row.pickLabel}>
                      {row.label}
                    </button>
                  ) : (
                    <span>{row.label}</span>
                  )}
                  {row.note && <span className="stats-note mono">{row.note}</span>}
                </span>
                {/* The share as a bar; the number beside it says the same, so the bar is hidden from screen readers. */}
                {bars && <span className="stats-bar" aria-hidden="true" style={{ '--share': `${(row.value / max) * 100}%` } as CSSProperties} />}
              </th>
              <td className="num mono">{num(row.value)}</td>
              {row.extra?.map((value, index) => (
                <td key={index} className={wideExtras ? 'num mono wide' : 'num mono'}>
                  {typeof value === 'number' ? num(value) : value}
                </td>
              ))}
              <td className="num mono">{pct(row.value, whole)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {more}
    </div>
  );
}

export interface Column<T> {
  key: string;
  label: string;
  /** Said by the header's tooltip and to screen readers: what the column counts. */
  hint?: string;
  render: (row: T) => ReactNode;
  /** Sortable by this value. Numbers sort largest first on the first click. */
  sort?: (row: T) => number | string;
  num?: boolean;
  /** The first column stays put while the rest scroll sideways. */
  sticky?: boolean;
  /** Long text that may wrap (paths); everything else stays on one line. */
  wrap?: boolean;
  /** Left out on a phone: the least needed numbers, so the text keeps its room. */
  wide?: boolean;
}

interface DataTableProps<T> {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T, index: number) => string;
  caption: string;
  limit?: number;
  initialSort?: string;
  rowClass?: (row: T) => string | undefined;
}

/** Marks a box whose content runs past its right edge, so a line on that edge can say it scrolls. */
function useOverflow<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [cut, setCut] = useState(false);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const check = () => setCut(box.scrollLeft + box.clientWidth < box.scrollWidth - 1);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(box);
    if (box.firstElementChild) observer.observe(box.firstElementChild);
    box.addEventListener('scroll', check, { passive: true });
    return () => {
      observer.disconnect();
      box.removeEventListener('scroll', check);
    };
  }, []);
  return [ref, cut] as const;
}

/** A table that scrolls sideways inside its own box when it's wider than the page, sortable by column. */
export function DataTable<T>({ rows, columns, rowKey, caption, limit = 8, initialSort, rowClass }: DataTableProps<T>) {
  const [sort, setSort] = useState<{ key: string; down: boolean } | null>(initialSort ? { key: initialSort, down: true } : null);
  const { shown, more } = useLimit(rows.length, limit);
  const [box, cut] = useOverflow<HTMLDivElement>();
  const [moved, setMoved] = useState(false);

  if (rows.length === 0) return <p className="stats-none">nothing yet</p>;

  const column = columns.find((c) => c.key === sort?.key);
  const sorted = column?.sort
    ? rows.toSorted((a, b) => {
        const [x, y] = [column.sort!(a), column.sort!(b)];
        const order = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y));
        return sort!.down ? -order : order;
      })
    : rows;

  function pick(c: Column<T>) {
    // Numbers start largest first, words from A.
    const firstDown = c.num ?? false;
    setSort((current) => (current?.key === c.key ? { key: c.key, down: !current.down } : { key: c.key, down: firstDown }));
  }

  return (
    <div>
      <div
        ref={box}
        className="stats-scroll"
        tabIndex={0}
        role="region"
        aria-label={caption}
        data-overflows={cut || undefined}
        onScroll={() => setMoved(true)}
      >
        <table className="stats-table">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              {columns.map((c) => {
                const active = sort?.key === c.key;
                return (
                  <th
                    key={c.key}
                    scope="col"
                    className={[c.num && 'num', c.sticky && 'sticky', c.wrap && 'wrap', c.wide && 'wide'].filter(Boolean).join(' ') || undefined}
                    aria-sort={active ? (sort!.down ? 'descending' : 'ascending') : undefined}
                    title={c.hint}
                  >
                    {c.sort ? (
                      <button type="button" className="sort-btn" aria-pressed={active} onClick={() => pick(c)}>
                        {c.label}
                        {/* Only on the sorted column, so every other heading ends where its numbers end. */}
                        {active && (
                          <span className="stats-arrow" aria-hidden="true">
                            {sort!.down ? '↓' : '↑'}
                          </span>
                        )}
                      </button>
                    ) : (
                      c.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sorted.slice(0, shown).map((row, index) => (
              <tr key={rowKey(row, index)} className={rowClass?.(row)}>
                {columns.map((c, at) => {
                  const className = [c.num && 'num mono', c.sticky && 'sticky', c.wrap && 'wrap', c.wide && 'wide'].filter(Boolean).join(' ') || undefined;
                  return at === 0 ? (
                    <th key={c.key} scope="row" className={className}>
                      {c.render(row)}
                    </th>
                  ) : (
                    <td key={c.key} className={className}>
                      {c.render(row)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Until it has been scrolled once, say that it can be. */}
      {cut && !moved && <p className="stats-scroll-hint">more columns to the right →</p>}
      {more}
    </div>
  );
}

/** A path, allowed to break after each slash rather than inside a word. Plain text either way. */
export function Path({ value }: { value: string }) {
  const parts = value.split(/(?<=\/)/);
  return (
    <span className="stats-path mono">
      {parts.map((part, index) => (
        <span key={index}>
          {part}
          {index < parts.length - 1 && <wbr />}
        </span>
      ))}
    </span>
  );
}
