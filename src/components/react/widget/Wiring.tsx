import { Cell, Legend, LegendKey, NAME, QUIET, series } from './parts';

/*
 * Which pin of one board goes to which pin of another: a microcontroller to a flash chip, a debug
 * probe to a header. One row per wire, read left to right. A wire is drawn as a filled thing, a
 * thick line in its colour between two squares, so it holds up like a cell does. Pin names line up
 * in columns, as in `Pinout`. On a phone the line shortens and each note moves under its pin. No JS.
 */

export interface Wire {
  /** The pin on the left device, as printed: GPIO18, 3V3, SWDIO. */
  from: string;
  /** The pin on the right device it goes to. */
  to: string;
  /** A few quiet words about the wire. */
  note?: string;
  /** Which of `groups` it belongs to; colours it. Without one it is the first colour. */
  group?: number;
}

interface WiringProps {
  /** What the wiring shows, in words, for screen readers. */
  label: string;
  /** The left device's name. */
  left: string;
  /** The right device's name. */
  right: string;
  wires: readonly Wire[];
  /** Names for the legend, by group number. Without them there is no legend. */
  groups?: readonly string[];
}

const PIN = 'font-mono text-2xs text-ink';
// Text beside a square is one cell tall and centred on it, so a note that wraps grows downwards.
const BESIDE = 'flex min-h-7 items-center sm:min-h-8';

export function Wiring({ label, left, right, wires, groups }: WiringProps) {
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
      {/* Left pin, square, wire, square, right pin, note. On a phone the note shares the right pin's column. */}
      <div className="grid grid-cols-[auto_auto_minmax(1.5rem,3rem)_auto_1fr] sm:grid-cols-[auto_auto_minmax(1.5rem,12rem)_auto_auto_1fr]">
        <p className={`col-start-1 mb-2 pr-2 text-right ${NAME}`}>{left}</p>
        <p className={`col-[5/-1] mb-2 pl-2 ${NAME}`}>{right}</p>
        <div role="list" className="col-span-full grid grid-cols-subgrid gap-y-0.75">
          {wires.map((wire, index) => {
            const color = series(wire.group ?? 0);
            return (
              <div key={index} role="listitem" className="col-span-full grid grid-cols-subgrid items-start">
                <span className={`justify-end pr-2 text-right ${BESIDE} ${PIN}`}>{wire.from}</span>
                <Cell color={color} />
                <span className="flex h-7 items-center sm:h-8" aria-hidden="true">
                  <span className="block h-0.75 w-full" style={{ background: color }} />
                </span>
                <Cell color={color} />
                <span className="sr-only">to</span>
                <span className="min-w-0 sm:contents">
                  <span className={`pl-2 ${BESIDE} ${PIN}`}>{wire.to}</span>
                  {wire.note && <span className={`block pb-1 pl-2 sm:flex sm:min-h-8 sm:items-center sm:pb-0 sm:pl-4 ${QUIET}`}>{wire.note}</span>}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
