/*
 * Rows and columns of data inside a figure: the table behind a chart, a list of measurements. The
 * draw call chart's table view, made general. A real <table> drawn by the post's own table styles,
 * so it matches every table in the text; the first column is the row's name. It scrolls sideways
 * inside the figure if it has to. No JS.
 */

export interface TableColumn {
  /** The column's heading. */
  name: string;
  /** Numbers: right-aligned, in mono with even figures. */
  numeric?: boolean;
  /** Identifiers or values that aren't counted: in mono, left-aligned. */
  mono?: boolean;
}

interface TableProps {
  /** What the table holds, in words, for screen readers. */
  label: string;
  columns: readonly TableColumn[];
  /** One array per row, one value per column. */
  rows: readonly (readonly (string | number)[])[];
  /** One quiet line under each row's name, such as where it was measured. */
  notes?: readonly (string | undefined)[];
  /** How a number is written. Groups thousands by default. */
  format?: (value: number) => string;
}

const groupThousands = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 }).format;

export function Table({ label, columns, rows, notes, format = groupThousands }: TableProps) {
  const write = (value: string | number) => (typeof value === 'number' ? format(value) : value);
  return (
    <div className="scrolls overflow-x-auto">
      {/* Headings may take two lines on a phone, so a few columns fit without scrolling. */}
      <table aria-label={label} className="[&_th]:align-bottom max-sm:[&_th]:whitespace-normal">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.name} scope="col" className={column.numeric ? 'text-right!' : undefined}>
                {column.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, y) => (
            <tr key={y}>
              {columns.map((column, x) => {
                const value = write(row[x] ?? '');
                const look = column.numeric ? 'text-right font-mono tabular-nums' : column.mono ? 'font-mono' : undefined;
                if (x > 0) {
                  return (
                    <td key={x} className={look}>
                      {value}
                    </td>
                  );
                }
                return (
                  <td key={x} className={look}>
                    <span className="font-medium text-ink">{value}</span>
                    {notes?.[y] && <span className="block text-xs text-mute">{notes[y]}</span>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
