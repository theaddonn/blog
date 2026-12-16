import { Bar, DATA, LABEL, series } from './parts';

/*
 * Regions stacked top to bottom: an address space, a stack frame, the sections of a file, the
 * layers of a protocol. Each is a full-width bar, with its addresses on the left at its top and
 * bottom edges and a note on the right. No JS.
 */

export interface MemoryRegion {
  /** The region's name: an identifier (.text, libc.so.6) or words (saved registers). */
  name: string;
  /** The address at its top edge. */
  from?: string;
  /** The address at its bottom edge. */
  to?: string;
  /** Its size, written at the right of the bar. */
  size?: string;
  /** A few words about it, beside the bar (under it on a phone). */
  note?: string;
  /** `used` is solid colour, `free` an empty box, `guard` a grey outline (set apart, not one of the regions). */
  kind?: 'used' | 'free' | 'guard';
  /** How many cells tall: 1 by default, 2 or 3 for a region that should stand out by size. */
  weight?: 1 | 2 | 3;
}

// Written out in full so Tailwind sees them: with and without the address and note columns.
const COLUMNS = {
  both: 'grid-cols-[auto_minmax(0,1fr)] sm:grid-cols-[auto_minmax(0,1fr)_minmax(0,14rem)]',
  addresses: 'grid-cols-[auto_minmax(0,1fr)]',
  notes: 'grid-cols-[minmax(0,1fr)] sm:grid-cols-[minmax(0,1fr)_minmax(0,14rem)]',
  neither: 'grid-cols-[minmax(0,1fr)]',
};

const LOOK = { used: 'filled', free: 'empty', guard: 'outline' } as const;

export function MemoryMap({ regions, label }: { regions: readonly MemoryRegion[]; label: string }) {
  const hasAddresses = regions.some((region) => region.from);
  const hasNotes = regions.some((region) => region.note);
  const columns = COLUMNS[hasAddresses ? (hasNotes ? 'both' : 'addresses') : hasNotes ? 'notes' : 'neither'];
  let used = 0;

  return (
    <ol className={`grid gap-x-4 gap-y-0.75 ${columns}`} aria-label={label}>
      {regions.map((region, index) => {
        const kind = region.kind ?? 'used';
        // Only regions in colour count, so free space and guards between them don't skip a colour.
        const color = kind === 'used' ? series(used++) : undefined;
        return (
          <li key={`${index}-${region.name}`} className="col-span-full grid grid-cols-subgrid">
            {hasAddresses && (
              <p className={`flex flex-col justify-between text-right leading-none ${DATA}`}>
                <span>{region.from}</span>
                {region.to && <span>{region.to}</span>}
              </p>
            )}
            <Bar color={color} look={LOOK[kind]} rows={region.weight} name={region.name} data={region.size} />
            {region.note && (
              <>
                <p className={`hidden self-center sm:block ${LABEL}`}>{region.note}</p>
                <p className={`mt-1 mb-2 sm:hidden ${hasAddresses ? 'col-start-2' : ''} ${LABEL}`}>{region.note}</p>
              </>
            )}
          </li>
        );
      })}
    </ol>
  );
}
