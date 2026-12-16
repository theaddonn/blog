import { DATA, QUIET, VALUE } from './parts';

/*
 * What a hobby build is made of: each part, how many, what it cost, and the total under them. The
 * sibling of Facts and FieldTable, with their rows and hairlines; one grid with table roles, so the
 * counts and prices line up down the list. Kept to a reading width, as Split's rows are. No JS.
 */

export interface BuildPart {
  /** What the part is, in words. */
  name: string;
  /** One quiet line under the name: which model, what it is for, where it came from. */
  note?: string;
  /** How many, 1 by default. Shown as "2 ×" when it is more than one. */
  count?: number;
  /** The price of one. Without one (something from the drawer) the row shows a dash and adds nothing. */
  price?: number;
  /** Makes the name a link to where it was bought. */
  href?: string;
}

interface PartsListProps {
  /** What the build is, in words, for screen readers. */
  label: string;
  /** The parts, in the order they are listed. */
  parts: readonly BuildPart[];
  /** The currency the prices are in, as an ISO code. */
  currency?: string;
}

export function PartsList({ label, parts, currency = 'EUR' }: PartsListProps) {
  const money = new Intl.NumberFormat('en-GB', { style: 'currency', currency }).format;
  const rows = parts.map((part) => {
    const count = part.count ?? 1;
    // Better to fail the build than to add up a part that can't be.
    if (!Number.isInteger(count) || count < 1) throw new Error(`PartsList "${label}": "${part.name}" has a count of ${count}.`);
    if (part.price !== undefined && !(part.price >= 0 && Number.isFinite(part.price))) throw new Error(`PartsList "${label}": "${part.name}" has a price of ${part.price}.`);
    return { ...part, count, cost: part.price === undefined ? undefined : part.price * count };
  });
  const total = rows.reduce((sum, row) => sum + (row.cost ?? 0), 0);

  return (
    // The rows' own padding is taken back at the top and bottom, as in Facts, so the body's padding is the only room around them.
    <div role="table" aria-label={label} className="-my-2.5 grid max-w-md grid-cols-[minmax(0,1fr)_auto_auto] gap-x-4">
      {rows.map((row, index) => (
        <div key={`${index}-${row.name}`} role="row" className={`col-span-full grid grid-cols-subgrid items-baseline py-2.5 ${index === 0 ? '' : 'border-t border-line'}`}>
          <span role="cell" className="min-w-0">
            {row.href ? (
              <a href={row.href} className="text-link text-sm wrap-anywhere">
                {row.name}
              </a>
            ) : (
              <span className="text-sm text-ink wrap-anywhere">{row.name}</span>
            )}
            {row.note && <span className={`mt-0.5 block ${QUIET}`}>{row.note}</span>}
          </span>
          <span role="cell" className={`text-right ${DATA}`}>
            {row.count > 1 ? `${row.count} ×${row.price === undefined ? '' : ` ${money(row.price)}`}` : ''}
          </span>
          <span role="cell" className={`text-right ${row.cost === undefined ? DATA : `tabular-nums ${VALUE}`}`}>
            {row.cost === undefined ? (
              <>
                <span aria-hidden="true">–</span>
                <span className="sr-only">no cost</span>
              </>
            ) : (
              money(row.cost)
            )}
          </span>
        </div>
      ))}
      <div role="row" className="col-span-full grid grid-cols-subgrid items-baseline border-t border-line-strong py-2.5">
        <span role="cell" className={QUIET}>
          total
        </span>
        <span role="cell" />
        <span role="cell" className={`text-right font-medium tabular-nums ${VALUE}`}>
          {money(total)}
        </span>
      </div>
    </div>
  );
}
