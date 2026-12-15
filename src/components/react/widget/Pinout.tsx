import { Cell, face, Legend, LegendKey, QUIET, series } from './parts';

/*
 * The pins of a chip, a connector or a board header. On a wide screen the part is drawn as a chip
 * is: a box with its name, the first half of the pins down its left side and the rest up its right,
 * each pin's number in a cell against the body. On a phone there is no body: one list of the pins.
 * No JS.
 */

export interface Pin {
  /** The pin's number, as printed: 1, A3, GPIO17. */
  number: string;
  /** What it is: VCC, MOSI, chip select. */
  name: string;
  /** A few quiet words about it. */
  note?: string;
  /** Which of `groups` it belongs to; colours its cell. Without one the cell is empty. */
  group?: number;
}

export function Pinout({ label, name, pins, groups }: { label: string; name: string; pins: readonly Pin[]; groups?: readonly string[] }) {
  return (
    <div role="group" aria-label={label}>
      {groups && groups.length > 0 && (
        <Legend>
          {groups.map((group, index) => (
            <LegendKey key={group} color={series(index)}>
              {group}
            </LegendKey>
          ))}
        </Legend>
      )}
      <Chip name={name} pins={pins} />
      <List pins={pins} />
    </div>
  );
}

function PinCell({ pin }: { pin: Pin }) {
  return pin.group === undefined ? <Cell look="empty">{pin.number}</Cell> : <Cell color={series(pin.group)}>{pin.number}</Cell>;
}

function Chip({ name, pins }: { name: string; pins: readonly Pin[] }) {
  const half = Math.ceil(pins.length / 2);
  const left = pins.slice(0, half);
  // The second half runs up the right side, so the last pin sits level with the first.
  const right = pins.slice(half).reverse();
  // The right side starts at the bottom when it has one pin fewer.
  const offset = half - right.length;

  return (
    <div
      role="list"
      className="hidden grid-cols-[minmax(0,1fr)_auto_auto_9rem_auto_auto_minmax(0,1fr)] gap-y-0.75 sm:grid"
      style={{ gridTemplateRows: `repeat(${half}, auto)` }}
    >
      <p className={`col-start-4 flex items-center justify-center border border-line-strong px-2 text-center text-ink wrap-anywhere ${face(name)}`} style={{ gridRow: '1 / -1' }}>
        {name}
      </p>
      {left.map((pin, index) => (
        <div key={pin.number} role="listitem" className="col-span-3 col-start-1 grid grid-cols-subgrid items-center" style={{ gridRow: index + 1 }}>
          <span className={`pr-4 text-right ${QUIET}`}>{pin.note}</span>
          <span className={`pr-2 text-right text-ink ${face(pin.name)}`}>{pin.name}</span>
          <PinCell pin={pin} />
        </div>
      ))}
      {right.map((pin, index) => (
        <div key={pin.number} role="listitem" className="col-span-3 col-start-5 grid grid-cols-subgrid items-center" style={{ gridRow: index + 1 + offset }}>
          <PinCell pin={pin} />
          <span className={`pl-2 text-ink ${face(pin.name)}`}>{pin.name}</span>
          <span className={`pl-4 ${QUIET}`}>{pin.note}</span>
        </div>
      ))}
    </div>
  );
}

function List({ pins }: { pins: readonly Pin[] }) {
  // A board header's pins go round the part in an order that only makes sense drawn; listed,
  // they read better by number, so numbered pins are sorted.
  const numbered = pins.every((pin) => /^\d+$/.test(pin.number));
  const ordered = numbered ? [...pins].sort((a, b) => +a.number - +b.number) : pins;

  return (
    <ol className="grid grid-cols-[auto_auto_minmax(0,1fr)] gap-y-0.75 sm:hidden">
      {ordered.map((pin) => (
        <li key={pin.number} className="col-span-full grid grid-cols-subgrid items-center">
          <PinCell pin={pin} />
          <span className={`pr-3 pl-2 text-ink ${face(pin.name)}`}>{pin.name}</span>
          <span className={`min-w-0 ${QUIET}`}>{pin.note}</span>
        </li>
      ))}
    </ol>
  );
}
