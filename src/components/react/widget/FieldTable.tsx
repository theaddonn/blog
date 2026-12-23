import { DATA, QUIET, series, Swatch, VALUE } from './parts';

/*
 * The fields of a structure as rows: offset, name, type, size and a note. It goes with a byte
 * layout of the same structure, so each name has a square in the colour its bytes have there.
 * On a phone each row becomes two lines. No JS.
 */

export interface StructField {
  /** Where the field starts, as written in the post ("0x08", "+12"). */
  offset: string;
  /** The field's name. */
  name: string;
  /** Its type, such as "u32" or "char[4]". */
  type: string;
  /** Its size, such as "4" or "n". */
  size?: string;
  /** What it holds, in a few words. */
  note?: string;
}

export function FieldTable({ fields, label }: { fields: readonly StructField[]; label: string }) {
  return (
    // One grid for the whole table, with each row on its lines, so the columns line up from row to row.
    <div role="table" aria-label={label} className="grid grid-cols-[auto_auto_minmax(0,1fr)] gap-x-5 sm:grid-cols-[auto_auto_auto_auto_minmax(0,1fr)]">
      <div role="row" className={`col-span-full grid grid-cols-subgrid pb-2 ${QUIET}`}>
        <span role="columnheader">offset</span>
        <span role="columnheader">field</span>
        <span role="columnheader">type</span>
        {/* Read out over their cells even where they aren't shown: size on a phone, note anywhere. */}
        <span role="columnheader" className="max-sm:sr-only">
          size
        </span>
        <span role="columnheader" className="sr-only">
          note
        </span>
      </div>
      {fields.map((field, index) => (
        <div key={`${field.offset}-${field.name}`} role="row" className="col-span-full grid grid-cols-subgrid items-baseline gap-y-0.5 border-t border-line py-2.5">
          <span role="cell" className={DATA}>
            {field.offset}
          </span>
          <span role="cell" className="flex items-baseline gap-2 text-sm text-ink">
            {/* The colour the field's bytes have in a byte layout of the same structure. */}
            <span className="flex flex-none self-center">
              <Swatch color={series(index)} />
            </span>
            {field.name}
          </span>
          <span role="cell" className={VALUE}>
            {field.type}
          </span>
          <span role="cell" className={DATA}>
            {field.size}
          </span>
          <span role="cell" className="col-span-2 text-sm text-body sm:col-span-1">
            {field.note}
          </span>
        </div>
      ))}
    </div>
  );
}
