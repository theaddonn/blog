import type { CSSProperties } from 'react';
import { DATA, Legend, LegendKey, series } from './parts';

/*
 * A map of small squares, each one of a few kinds: the pages of an arena, the tiles of a chunk, a
 * table of opcodes. Each row is a string with one character per square; `kinds` says what each
 * character is. Smaller than cells, so a whole map fits; too wide for a phone, it scrolls inside the
 * figure. No JS.
 */

type Look = 'filled' | 'outline' | 'empty';

export interface GridKind {
  /** What a square of this kind is, for the legend. */
  name: string;
  /** Solid in the next series colour (the default), outlined in the colour of the filled kind before it, or a hairline box. */
  look?: Look;
}

interface GridProps {
  /** What the map shows, in words, for screen readers. */
  label: string;
  /** One string per row, one character per square. */
  rows: readonly string[];
  /** What each character is, in the legend's order. */
  kinds: Readonly<Record<string, GridKind>>;
  /** Above the columns, one per column ("" for none), such as the low nibble. */
  columnLabels?: readonly string[];
  /** Left of the rows, one per row, such as offsets. */
  rowLabels?: readonly string[];
}

const SQUARE = 'size-3 sm:size-4';

export function Grid({ label, rows, kinds, columnLabels, rowLabels }: GridProps) {
  // Each kind's colour: filled kinds take the series in order, an outline the last filled one's.
  const looks = new Map<string, { look: Look; color?: string }>();
  let filled = -1;
  for (const [char, kind] of Object.entries(kinds)) {
    const look = kind.look ?? 'filled';
    if (look === 'filled') filled++;
    looks.set(char, { look, color: look === 'empty' || filled < 0 ? undefined : series(filled) });
  }
  const width = Math.max(...rows.map((row) => [...row].length));
  for (const row of rows) {
    // Better to fail the build than to draw a square nobody can read.
    for (const char of row) if (!looks.has(char)) throw new Error(`Grid "${label}": "${char}" is not one of the kinds.`);
  }
  const template = { gridTemplateColumns: `${rowLabels ? 'auto ' : ''}repeat(${width}, max-content)` };

  return (
    <>
      <Legend>
        {Object.entries(kinds).map(([char, kind]) => (
          <LegendKey key={char} color={looks.get(char)!.color} look={looks.get(char)!.look}>
            {kind.name}
          </LegendKey>
        ))}
      </Legend>
      <div className="scrolls overflow-x-auto">
        <div role="img" aria-label={label} className="grid w-max gap-0.5 sm:gap-0.75" style={template}>
          {columnLabels && (
            <>
              {rowLabels && <span />}
              {Array.from({ length: width }, (_, index) => (
                // Centred over its column; a label wider than a square spills over its neighbours' empty heads.
                <span key={index} className={`flex justify-center pb-1 leading-none whitespace-nowrap ${DATA}`}>
                  {columnLabels[index] ?? ''}
                </span>
              ))}
            </>
          )}
          {rows.map((row, y) => (
            <Row key={y} row={row} width={width} looks={looks} rowLabel={rowLabels ? (rowLabels[y] ?? '') : undefined} />
          ))}
        </div>
      </div>
    </>
  );
}

function Row({ row, width, looks, rowLabel }: { row: string; width: number; looks: Map<string, { look: Look; color?: string }>; rowLabel?: string }) {
  const chars = [...row];
  return (
    <>
      {rowLabel !== undefined && <span className={`flex items-center pr-2 leading-none ${DATA}`}>{rowLabel}</span>}
      {Array.from({ length: width }, (_, x) => {
        const kind = chars[x] === undefined ? undefined : looks.get(chars[x]!);
        if (!kind) return <span key={x} className={SQUARE} />;
        return <Square key={x} look={kind.look} color={kind.color} />;
      })}
    </>
  );
}

function Square({ look, color }: { look: Look; color?: string }) {
  if (look === 'empty') return <span className={`${SQUARE} border border-line-strong`} />;
  if (look === 'outline')
    return <span className={`${SQUARE} ${color ? 'byte-outline' : 'shadow-[inset_0_0_0_2px_var(--line-strong)]'}`} style={color ? ({ '--series': color } as CSSProperties) : undefined} />;
  return <span className={SQUARE} style={{ background: color }} />;
}
