import type { CSSProperties } from 'react';
import { DATA, LABEL, Legend, LegendKey, QUIET, series, VALUE } from './parts';

/*
 * Which things have, support or allow which: versions against features, roles against
 * permissions. A square per cell: solid for yes, outlined for partly, a hairline box for no; any
 * other value is written out. A grid with table roles rather than a <table>, so the post's own
 * table styles don't reach it. No JS.
 */

type Value = 'yes' | 'no' | 'partial' | (string & {});

export interface MatrixRow {
  /** The row's heading. */
  name: string;
  /** One value per column: `yes`, `no`, `partial`, or anything else to write it out. */
  cells: readonly Value[];
}

const WORDS = { yes: 'yes', partial: 'partly', no: 'no' } as const;

export function Matrix({
  label,
  columns,
  rows,
  mono,
}: {
  label: string;
  columns: readonly string[];
  rows: readonly MatrixRow[];
  /** Which headings are identifiers, so mono. */
  mono?: 'rows' | 'columns' | 'both';
}) {
  const seen = new Set(rows.flatMap((row) => row.cells));
  const rowFace = mono === 'rows' || mono === 'both' ? VALUE : LABEL;
  const columnFace = mono === 'columns' || mono === 'both' ? DATA : QUIET;
  // A column is never narrower than its heading's longest word, so headings wrap between words only.
  // The row names keep a usable width (two or three words to a line); a grid too wide for a phone
  // scrolls sideways inside the figure rather than squeezing them to a word each.
  const template = { gridTemplateColumns: `minmax(${columns.length > 2 ? '8rem' : 'min-content'}, max-content) repeat(${columns.length}, minmax(auto, 7rem))` };

  return (
    <>
      <Legend>
        {seen.has('yes') && <LegendKey color={series(0)}>yes</LegendKey>}
        {seen.has('partial') && (
          <LegendKey color={series(0)} look="outline">
            partly
          </LegendKey>
        )}
        {seen.has('no') && <LegendKey look="empty">no</LegendKey>}
      </Legend>
      {/* Relative, so the screen-reader words (absolute) scroll with the grid instead of widening the page. */}
      <div className="relative scrolls overflow-x-auto">
        <div role="table" aria-label={label} className="grid" style={template}>
          <div role="row" className="col-span-full grid grid-cols-subgrid items-end pb-2">
            {/* The corner is an empty cell, not a heading: the table's label says what its rows are. */}
            <span role="cell" className="pr-4" />
            {columns.map((column) => (
              <span key={column} role="columnheader" className={`px-1 text-center ${columnFace}`}>
                {column}
              </span>
            ))}
          </div>
          {rows.map((row) => (
            <div key={row.name} role="row" className="col-span-full grid grid-cols-subgrid items-center border-t border-line py-2.5">
              <span role="rowheader" className={`pr-4 wrap-break-word ${rowFace}`}>
                {row.name}
              </span>
              {columns.map((column, index) => (
                <span key={column} role="cell" className="flex justify-center px-1 leading-4">
                  <Mark value={row.cells[index] ?? ''} />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function Mark({ value }: { value: Value }) {
  if (!Object.hasOwn(WORDS, value)) return <span className={DATA}>{value}</span>;
  const word = WORDS[value as keyof typeof WORDS];
  const look = value === 'yes' ? '' : value === 'partial' ? 'byte-outline' : 'border border-line-strong';
  const style = value === 'yes' ? { background: series(0) } : value === 'partial' ? ({ '--series': series(0) } as CSSProperties) : undefined;
  return (
    <span className={`size-4 ${look}`} style={style}>
      <span className="sr-only">{word}</span>
    </span>
  );
}
