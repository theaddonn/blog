import { Bracket, Cell, CELL_HEIGHT, DATA, LABEL, Legend, LegendKey, series } from './parts';

/*
 * A string cut into named pieces: the parts of a URL, a crafted path or payload, a line of source
 * as its tokens, a command line and its arguments. A byte layout for text, drawn as a calculation
 * is: each piece in a cell, a bracket under it with its name and a note; separators sit bare
 * between the cells. No JS.
 */

export interface TokenPiece {
  /** The piece exactly as it is in the string. A piece of only spaces shows one ␣ per space. */
  text: string;
  /** What it is, in words, under a bracket. A piece without a name has no bracket. */
  name?: string;
  /** A value or a type, in mono under the name. */
  note?: string;
  /** Fills it with `series(kind)`; pieces of one kind share a colour. Without one it is an open box. */
  kind?: number;
}

/** A plain string is a separator between pieces (`://`, `/`, `?`, `=`, a space); an object is a piece. */
export type TokenPart = string | TokenPiece;

interface TokensProps {
  /** What the string is and how it is cut, in words, for screen readers. */
  label: string;
  /** The pieces and separators, left to right. */
  parts: readonly TokenPart[];
  /** The kinds' names for a legend above, by index. */
  kinds?: readonly string[];
}

export function Tokens({ label, parts, kinds }: TokensProps) {
  for (const part of parts) {
    if (typeof part === 'string') {
      if (!part) throw new Error('Tokens: a separator is empty.');
      continue;
    }
    if (!part.text) throw new Error('Tokens: a piece has no text.');
    if (part.note && !part.name) throw new Error(`Tokens: "${part.text}" has a note but no name to go under.`);
    if (part.kind !== undefined && (!Number.isInteger(part.kind) || part.kind < 0)) throw new Error(`Tokens: "${part.text}" has kind ${part.kind}.`);
    if (part.kind !== undefined && kinds && part.kind >= kinds.length) throw new Error(`Tokens: "${part.text}" has kind ${part.kind}, but only ${kinds.length} kinds are named.`);
  }

  return (
    <div role="group" aria-label={label}>
      {kinds && kinds.length > 0 && (
        <Legend>
          {kinds.map((kind, index) => (
            <LegendKey key={kind} color={series(index)}>
              {kind}
            </LegendKey>
          ))}
        </Legend>
      )}
      <ol className="flex flex-wrap items-start gap-x-3 gap-y-5">
        {chunks(parts).map((chunk, index) => (
          // A chunk never splits, so a line breaks before a separator (or after a space), never inside one.
          <li key={index} className="flex min-w-0 items-start gap-x-3">
            {chunk.map((part, partIndex) => (typeof part === 'string' ? <Separator key={partIndex} text={part} /> : <Piece key={partIndex} piece={part} />))}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Groups the parts into the pieces a line may break between: a separator with the piece after it, a space with the piece before it. */
function chunks(parts: readonly TokenPart[]): TokenPart[][] {
  const result: TokenPart[][] = [];
  let current: TokenPart[] = [];
  for (const part of parts) {
    const complete = current.some((item) => typeof item !== 'string');
    if (complete && typeof part === 'string' && /^\s+$/.test(part)) {
      current.push(part);
      continue;
    }
    if (complete) {
      result.push(current);
      current = [];
    }
    current.push(part);
  }
  if (current.length) result.push(current);
  return result;
}

function Separator({ text }: { text: string }) {
  return <span className={`${CELL_HEIGHT} flex flex-none items-center whitespace-pre font-mono text-2xs text-mute`}>{text}</span>;
}

function Piece({ piece }: { piece: TokenPiece }) {
  const spaces = /^ +$/.test(piece.text) ? piece.text.length : 0;
  const filled = piece.kind !== undefined;

  return (
    <span className="block min-w-0">
      {/* The bracket is as wide as the piece, even when the name under it is wider. */}
      <span className="block w-fit max-w-full">
        {/* One or two characters sit in a square cell, like a byte; anything longer in a wide one. */}
        <Cell wide={(spaces || piece.text.length) > 2} look={filled ? 'filled' : 'open'} color={filled ? series(piece.kind!) : undefined}>
          {spaces ? (
            <>
              <span className={filled ? undefined : 'text-mute'} aria-hidden="true">
                {'␣'.repeat(spaces)}
              </span>
              <span className="sr-only">{spaces === 1 ? 'a space' : `${spaces} spaces`}</span>
            </>
          ) : (
            // Stays on one line; only a piece wider than the figure breaks, anywhere.
            <span className="min-w-0 whitespace-pre-wrap wrap-anywhere">{piece.text}</span>
          )}
        </Cell>
        {piece.name && <Bracket />}
      </span>
      {piece.name && (
        <span className="mt-1.5 block leading-snug">
          <span className={`block ${LABEL}`}>{piece.name}</span>
          {piece.note && <span className={`block ${DATA}`}>{piece.note}</span>}
        </span>
      )}
    </span>
  );
}
