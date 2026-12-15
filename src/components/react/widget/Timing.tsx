import type { CSSProperties } from 'react';
import { DATA, VALUE } from './parts';

/*
 * Signals over time: a bus transfer, a handshake on wires. One row per signal, its name at the
 * left and its trace stepping between low and high across equal ticks; an unknown stretch is an
 * empty box, a stretch of data an outlined box with its value in it. No JS.
 */

export interface TimingSignal {
  /** The signal's name, such as SCLK or CS. */
  name: string;
  /** One character per tick: `0` low, `1` high, `x` unknown, `.` the same as the tick before. */
  wave: string;
  /** For a data line: the value of each run of 0s or 1s, in order (unknown runs take none). */
  values?: readonly string[];
}

interface Run {
  level: string;
  start: number;
  length: number;
}

/** Splits a wave into runs of the same character, with `.` taking the one before it. */
function runs(wave: string): Run[] {
  const out: Run[] = [];
  let level = 'x';
  [...wave].forEach((char, tick) => {
    if (char !== '.') level = char;
    const last = out[out.length - 1];
    if (last?.level === level) last.length++;
    else out.push({ level, start: tick, length: 1 });
  });
  return out;
}

const HIGH = 0.75;
const LOW = 27.25;

/** The line for the 0 and 1 stretches, in ticks across and pixels down. Unknown stretches break it. */
function trace(list: readonly Run[]): string {
  let path = '';
  let previous: Run | undefined;
  for (const run of list) {
    if (run.level !== '0' && run.level !== '1') {
      previous = undefined;
      continue;
    }
    const y = run.level === '1' ? HIGH : LOW;
    // A vertical edge where the level changes; a fresh start after an unknown stretch.
    path += previous ? ` V ${y}` : ` M ${run.start} ${y}`;
    path += ` H ${run.start + run.length}`;
    previous = run;
  }
  return path.trim();
}

export function Timing({ label, signals, ticks }: { label: string; signals: readonly TimingSignal[]; ticks?: readonly string[] }) {
  const count = Math.max(...signals.map((signal) => signal.wave.length));
  const at = (tick: number) => `${(tick / count) * 100}%`;
  // Past 16 ticks a phone can't give each one room, so the trace keeps a width and scrolls.
  const wide = count > 16;

  return (
    <div className="scrolls overflow-x-auto" role="group" aria-label={label}>
      <div className="flex gap-4">
        <div className="flex flex-none flex-col gap-3">
          {signals.map((signal) => (
            <p key={signal.name} className={`flex h-7 items-center sm:h-8 ${VALUE}`}>
              {signal.name}
            </p>
          ))}
        </div>
        <div
          className={`min-w-0 grow ${wide ? 'max-sm:min-w-[calc(var(--ticks)*1.25rem)]' : ''}`}
          style={{ '--ticks': count } as CSSProperties}
          aria-hidden="true"
        >
          <div className="relative flex flex-col gap-3">
            {Array.from({ length: count + 1 }, (_, tick) => (
              <span
                key={tick}
                className="absolute inset-y-0 w-px bg-line"
                style={{ left: tick === count ? 'calc(100% - 1px)' : at(tick) }}
              />
            ))}
            {signals.map((signal) => (
              <Row key={signal.name} signal={signal} count={count} at={at} />
            ))}
          </div>
          {ticks && (
            <div className="mt-1.5 grid" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
              {Array.from({ length: count }, (_, tick) => (
                <span key={tick} className={`text-center leading-4 ${DATA}`}>
                  {ticks[tick] ?? ''}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ signal, count, at }: { signal: TimingSignal; count: number; at: (tick: number) => string }) {
  const list = runs(signal.wave);
  const data = signal.values !== undefined;
  let value = 0;

  return (
    <div className="relative h-7 sm:h-8">
      {list.map((run) => {
        const level = run.level === '0' || run.level === '1';
        if (level && !data) return null;
        // Boxes stand 3px apart, as cells do.
        const place: CSSProperties = { left: `calc(${at(run.start)} + 1.5px)`, width: `calc(${at(run.length)} - 3px)` };
        // Unknown or don't-care: a grey block with nothing in it.
        if (!level) return <span key={run.start} className="absolute inset-y-0 bg-sunken" style={place} />;
        const text = signal.values?.[value++];
        return (
          <span
            key={run.start}
            // A hairline box, like an open cell: a value on the line is data, not one of the figure's colours.
            className={`absolute inset-y-0 flex items-center justify-center overflow-hidden border border-line-strong bg-paper px-1 whitespace-nowrap ${VALUE}`}
            style={place}
          >
            {text}
          </span>
        );
      })}
      {!data && (
        <svg className="absolute inset-0 size-full overflow-visible text-ink" viewBox={`0 0 ${count} 28`} preserveAspectRatio="none">
          <path d={trace(list)} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        </svg>
      )}
    </div>
  );
}
