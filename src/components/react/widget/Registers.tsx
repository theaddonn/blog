import { Cell, CELL_HEIGHT, DATA, QUIET, series, VALUE } from './parts';

/*
 * The state of a machine at one moment: the registers at a crash or a breakpoint, a struct's fields
 * at a point in a trace, the variables at a line. Name, value, and a few words on the ones that
 * matter; the values the text talks about are filled in colour. No JS.
 */

export interface Register {
  /** The register, field or variable: rip, eflags, hdr->len. */
  name: string;
  /** Its value as the debugger shows it. */
  value: string;
  /** A few words after the value: what it is, where it points. */
  note?: string;
  /** Fills the value with `series(mark)`: the ones the text talks about. */
  mark?: number;
}

// Written out in full so Tailwind sees them. Each entry is a name track and a value track; always one entry to a row on a phone.
const COLUMNS = {
  1: 'grid-cols-[auto_minmax(0,1fr)]',
  2: 'grid-cols-[auto_minmax(0,1fr)] sm:grid-cols-[auto_minmax(0,1fr)_auto_minmax(0,1fr)]',
  3: 'grid-cols-[auto_minmax(0,1fr)] sm:grid-cols-[auto_minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)]',
};

export function Registers({ label, registers, columns = 2 }: { label: string; registers: readonly Register[]; columns?: 1 | 2 | 3 }) {
  return (
    // One grid, filled row by row, so each name column is as wide as the longest name in it.
    <div role="list" aria-label={label} className={`grid gap-x-5 gap-y-0.75 ${COLUMNS[columns]}`}>
      {registers.map((register) => (
        <div key={register.name} role="listitem" className="col-span-2 grid grid-cols-subgrid items-baseline gap-x-3">
          <span className={DATA}>{register.name}</span>
          <span className="flex min-w-0 flex-wrap items-baseline gap-x-3">
            {register.mark === undefined ? (
              // As tall as a cell and padded like one, so plain values line up with filled ones.
              <span className={`${CELL_HEIGHT} flex items-center px-2.5 ${VALUE} wrap-anywhere`}>{register.value}</span>
            ) : (
              <Cell wide color={series(register.mark)}>
                {register.value}
              </Cell>
            )}
            {register.note && <span className={QUIET}>{register.note}</span>}
          </span>
        </div>
      ))}
    </div>
  );
}
