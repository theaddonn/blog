import { Bracket, Cell, CELL_HEIGHT, DATA, LABEL, series } from './parts';

/*
 * One calculation written out with its terms named: how an address or an offset is computed, how
 * a size or a checksum comes about. Each term is drawn like a field of a byte layout (its value in
 * a cell, a bracket, its name and type under it); operators sit between them on the cells' row. No JS.
 */

export interface CalcTerm {
  /** The value as the post writes it: 0x7f3a1c00, 37, sizeof(T). */
  value: string;
  /** What it is, in words, under a bracket. A term without a name has no bracket. */
  name?: string;
  /** Its type or unit, under the name. */
  type?: string;
  /** Fills it with `series(mark)`: the result, or the one term that matters. Unmarked terms are empty boxes. */
  mark?: number;
}

/** A plain string is an operator or a bracket (`+`, `×`, `=`, `(`, `)`, `<<`, `&`); an object is a term. */
export type CalcPart = string | CalcTerm;

export function Calc({ label, parts }: { label: string; parts: readonly CalcPart[] }) {
  return (
    <div role="math" aria-label={label} className="flex flex-wrap items-start gap-x-3 gap-y-5">
      {chunks(parts).map((chunk, index) => (
        // A chunk never splits, so a line breaks before an operator, never after it.
        <span key={index} className="flex items-start gap-x-3">
          {chunk.map((part, partIndex) => (typeof part === 'string' ? <Operator key={partIndex} text={part} /> : <Term key={partIndex} term={part} />))}
        </span>
      ))}
    </div>
  );
}

/** Groups the parts into the pieces a line may break between: an operator with the term after it, a closing bracket with the term before it. */
function chunks(parts: readonly CalcPart[]): CalcPart[][] {
  const result: CalcPart[][] = [];
  let current: CalcPart[] = [];
  for (const part of parts) {
    if (typeof part === 'string' && part !== ')' && current.some((item) => typeof item !== 'string')) {
      result.push(current);
      current = [];
    }
    current.push(part);
  }
  if (current.length) result.push(current);
  return result;
}

function Operator({ text }: { text: string }) {
  return <span className={`${CELL_HEIGHT} flex flex-none items-center font-mono text-2xs text-mute`}>{text}</span>;
}

function Term({ term }: { term: CalcTerm }) {
  return (
    <span className="block min-w-0">
      {/* The bracket is as wide as the value, even when the name under it is wider. */}
      <span className="block w-fit">
        {/* One or two characters sit in a square cell, like a byte; anything longer in a wide one. */}
        <Cell wide={term.value.length > 2} look={term.mark === undefined ? 'open' : 'filled'} color={term.mark === undefined ? undefined : series(term.mark)}>
          {term.value}
        </Cell>
        {term.name && <Bracket />}
      </span>
      {term.name && (
        <span className="mt-1.5 block leading-snug">
          <span className={`block ${LABEL}`}>{term.name}</span>
          {term.type && <span className={`block ${DATA}`}>{term.type}</span>}
        </span>
      )}
    </span>
  );
}
