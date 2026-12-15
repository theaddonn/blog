import { DATA, LABEL, series, VALUE } from './parts';

/*
 * An annotated listing: disassembly, bytecode, a log. One line per row in mono with its address
 * and raw bytes, a note in words at the right, and lines that belong together marked with a bar
 * down their left edge. No syntax colours. A long line scrolls inside the listing. No JS.
 */

export interface ListingLine {
  /** The line's address or number. */
  addr?: string;
  /** Its raw bytes, as written in the dump. Hidden on a phone. */
  bytes?: string;
  /** The instruction or the line itself. */
  text: string;
  /** A few words about it, at the right (under the line on a phone). */
  note?: string;
  /** A series index; consecutive lines with the same mark are one group. */
  mark?: number;
}

export function Listing({ lines, label }: { lines: readonly ListingLine[]; label: string }) {
  const hasAddresses = lines.some((line) => line.addr);
  const hasBytes = lines.some((line) => line.bytes);

  return (
    // The listing scrolls sideways by itself, never the page. Rows span every column, so a marked
    // row's background and bar run the full width, scrolled or not.
    <ol
      className="grid grid-cols-[auto_minmax(max-content,1fr)] scrolls overflow-x-auto sm:grid-cols-[auto_auto_max-content_minmax(10rem,1fr)]"
      aria-label={label}
    >
      {lines.map((line, index) => (
        <li
          key={index}
          className={`col-span-full grid grid-cols-subgrid border-l-3 pr-3 pl-3 ${line.mark === undefined ? 'border-transparent' : 'bg-sunken'}`}
          style={line.mark === undefined ? undefined : { borderLeftColor: series(line.mark) }}
        >
          <span className={`leading-6 ${hasAddresses ? 'pr-5' : ''} ${DATA}`}>{line.addr}</span>
          <span className={`hidden whitespace-pre leading-6 sm:block ${hasBytes ? 'pr-5' : ''} ${DATA}`}>{line.bytes}</span>
          <span className={`whitespace-pre leading-6 ${VALUE}`}>{line.text}</span>
          {/* On a phone the note goes under the line; it takes the column's width without widening it. */}
          {line.note && (
            <span className={`col-start-2 w-0 min-w-full pb-1 leading-snug sm:col-start-auto sm:w-auto sm:min-w-0 sm:pb-0 sm:pl-5 sm:leading-6 ${LABEL}`}>{line.note}</span>
          )}
        </li>
      ))}
    </ol>
  );
}
