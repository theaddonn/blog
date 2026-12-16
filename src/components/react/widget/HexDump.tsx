import { inkOn } from './colors';
import { DATA, Legend, LegendKey, series, VALUE } from './parts';

/*
 * The classic hex dump: an offset, sixteen bytes and the same bytes as text on each row, with
 * ranges marked as solid bars of colour behind their bytes and named in a legend above. Drawn as
 * text, not cells, so it stays as dense as the dump it stands for. No JS.
 */

export interface HexMark {
  /** Offset of the first byte, counted like the offset column (so `start` included). */
  from: number;
  /** Offset of the last byte, inclusive. */
  to: number;
  /** What the range is, in words. */
  name: string;
}

interface HexDumpProps {
  /** What the dump shows, in words, for screen readers. */
  label: string;
  /** The bytes in hex; spaces are ignored. */
  bytes: string;
  /** Offset of the first byte. */
  start?: number;
  /** Ranges to mark, in order, not overlapping. */
  marks?: readonly HexMark[];
}

export function HexDump({ label, bytes, start = 0, marks = [] }: HexDumpProps) {
  const data = (bytes.replace(/\s+/g, '').match(/.{1,2}/g) ?? []).map((pair) => pair.toLowerCase());
  // Which mark each byte is in, or -1.
  const markOf = data.map((_, index) => marks.findIndex((mark) => start + index >= mark.from && start + index <= mark.to));

  return (
    <div role="img" aria-label={label}>
      {marks.length > 0 && (
        <Legend>
          {marks.map((mark, index) => (
            <LegendKey key={mark.name} color={series(index)}>
              {mark.name}
            </LegendKey>
          ))}
        </Legend>
      )}
      {/* Sixteen to a row from a tablet up, eight on a phone. */}
      <div className="hidden sm:block">
        <Rows data={data} markOf={markOf} start={start} perRow={16} />
      </div>
      <div className="sm:hidden">
        <Rows data={data} markOf={markOf} start={start} perRow={8} />
      </div>
    </div>
  );
}

function Rows({ data, markOf, start, perRow }: { data: string[]; markOf: number[]; start: number; perRow: number }) {
  const rows = Array.from({ length: Math.ceil(data.length / perRow) }, (_, row) => row * perRow);

  return (
    <div className="flex flex-col gap-0.75" aria-hidden="true">
      {rows.map((first) => (
        <div key={first} className="flex items-center">
          <span className={`mr-5 ${DATA}`}>{(start + first).toString(16).padStart(8, '0')}</span>
          <span className="flex">
            {Array.from({ length: perRow }, (_, column) => {
              const index = first + column;
              const mark = markOf[index] ?? -1;
              // The wider gap in the middle is filled too when a range runs across it, so the range stays one bar.
              const gap =
                perRow === 16 && column === 7 ? (
                  <span key="gap" className="w-2" style={mark >= 0 && markOf[index + 1] === mark ? { background: series(mark) } : undefined} />
                ) : null;
              return [
                <Byte key={column} value={data[index]} mark={mark} />,
                gap,
              ];
            })}
          </span>
          {perRow === 16 && (
            // The text column only from 768px: with it, sixteen bytes don't fit a column just over 640px.
            <span className={`ml-5 hidden whitespace-pre md:inline ${DATA}`}>
              {Array.from({ length: perRow }, (_, column) => {
                const index = first + column;
                const byte = data[index];
                return (
                  <span key={column} className={(markOf[index] ?? -1) >= 0 ? 'text-ink' : undefined}>
                    {byte === undefined ? ' ' : printable(byte)}
                  </span>
                );
              })}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

function Byte({ value, mark }: { value?: string; mark: number }) {
  if (mark < 0) return <span className={`grid h-5.5 w-5.5 place-items-center ${VALUE}`}>{value}</span>;
  const color = series(mark);
  return (
    <span className="grid h-5.5 w-5.5 place-items-center font-mono text-2xs font-medium" style={{ background: color, color: inkOn(color) }}>
      {value}
    </span>
  );
}

const printable = (byte: string) => {
  const code = parseInt(byte, 16);
  return code >= 0x20 && code < 0x7f ? String.fromCharCode(code) : '.';
};
