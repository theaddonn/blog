import { DATA, series } from './parts';

/*
 * What changed in a file: a patch, a config change. Listing's rows: the line number, a column
 * for + or −, then the line in mono. No red or green: an added line is ink on the sunken grey
 * with a bar down its left edge, a removed one is struck through in the quiet grey. A long line
 * scrolls inside the diff. No JS.
 */

export interface DiffLine {
  /** Unchanged, added or removed. */
  kind: 'same' | 'add' | 'remove';
  /** The line itself, spaces kept. */
  text: string;
  /** Its line number. */
  number?: number;
}

const SIGN = { same: '', add: '+', remove: '−' } as const;
const SPOKEN = { same: '', add: 'added: ', remove: 'removed: ' } as const;
const TEXT = { same: 'text-body', add: 'text-ink', remove: 'text-mute' } as const;

export function Diff({ label, lines, name }: { label: string; lines: readonly DiffLine[]; name?: string }) {
  const hasNumbers = lines.some((line) => line.number !== undefined);

  return (
    <div>
      {name && <p className={`mb-2 ${DATA}`}>{name}</p>}
      {/* Rows span every column, so an added line's background and bar run the full width, scrolled or not. */}
      <ol className="grid grid-cols-[auto_auto_minmax(max-content,1fr)] scrolls overflow-x-auto" aria-label={label}>
        {lines.map((line, index) => (
          <li
            key={index}
            className={`col-span-full grid grid-cols-subgrid border-l-3 pr-3 pl-3 ${line.kind === 'add' ? 'bg-sunken' : 'border-transparent'}`}
            style={line.kind === 'add' ? { borderLeftColor: series(0) } : undefined}
          >
            <span className={`leading-6 ${hasNumbers ? 'pr-5' : ''} ${DATA}`}>{line.number}</span>
            <span className={`w-2 leading-6 mr-3 ${DATA}`} aria-hidden="true">
              {SIGN[line.kind]}
            </span>
            <span className={`whitespace-pre font-mono text-2xs leading-6 ${TEXT[line.kind]}`}>
              <span className="sr-only">{SPOKEN[line.kind]}</span>
              {/* The indent is left unstruck, so the line through a removed line starts where its text does. */}
              {/^\s*/.exec(line.text)![0]}
              <span className={line.kind === 'remove' ? 'line-through' : undefined}>{line.text.trimStart()}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
