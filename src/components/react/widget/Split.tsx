import { CELL_GAP, DATA, LABEL, QUIET, series, Swatch, VALUE } from './parts';

/*
 * One whole divided into its parts: a frame's 16.6 ms by stage, a file by section, a binary by
 * segment. One bar a cell high, each part as wide as its share, and the parts as rows under it
 * with their values and shares. Anything the parts don't cover is the grey rest. No JS.
 */

export interface SplitPart {
  /** What the part is. */
  name: string;
  value: number;
  /** One quiet line under the name. */
  note?: string;
}

interface SplitProps {
  /** What the split shows, in words, for screen readers. */
  label: string;
  /** The parts, in the order they are drawn. */
  parts: readonly SplitPart[];
  /** The whole, when the parts don't add up to it: the rest is drawn in the neutral grey. */
  total?: number;
  /** The rest's name. */
  rest?: string;
  /** How a value is written. */
  format?: (value: number) => string;
}

const formatValue = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 }).format;
const formatShare = new Intl.NumberFormat('en-GB', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }).format;

export function Split({ label, parts, total, rest = 'everything else', format = formatValue }: SplitProps) {
  const sum = parts.reduce((all, part) => all + part.value, 0);
  const whole = total ?? sum;
  // Better to fail the build than to draw parts bigger than their whole.
  if (sum > whole) throw new Error(`Split "${label}": the parts add up to more than the total.`);
  // A sliver of float error is not a part.
  const left = whole - sum > whole * 1e-9 ? whole - sum : 0;
  const rows = [...parts.map((part, index) => ({ ...part, color: series(index) as string | undefined })), ...(left ? [{ name: rest, value: left, note: undefined, color: undefined }] : [])];

  return (
    <div role="group" aria-label={label}>
      <div className={`flex h-7 sm:h-8 ${CELL_GAP}`} aria-hidden="true">
        {rows.map((row) => (
          <span
            key={row.name}
            className={row.color ? undefined : 'bg-line-strong'}
            // Grown by its value from nothing, so the shares hold with the gaps taken out; a tiny part still shows.
            style={{ flex: `${row.value} 1 0`, minWidth: 2, background: row.color }}
          />
        ))}
      </div>

      {/* Kept to a reading width, so a value is never a long way from its name on a wide figure. */}
      <div className="mt-4 grid max-w-md grid-cols-[minmax(0,1fr)_auto_3.25rem] gap-x-4 gap-y-2">
        {rows.map((row) => (
          <div key={row.name} className="col-span-full grid grid-cols-subgrid items-baseline">
            <span className="min-w-0">
              <span className={`flex items-center gap-2 ${LABEL}`}>
                <Swatch color={row.color} />
                {row.name}
              </span>
              {row.note && <span className={`block pl-4.5 ${QUIET}`}>{row.note}</span>}
            </span>
            <span className={`text-right tabular-nums ${VALUE}`}>{format(row.value)}</span>
            <span className={`text-right ${DATA}`}>{formatShare(row.value / whole)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
