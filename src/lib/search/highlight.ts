import { fold } from './fold';

export interface Segment {
  text: string;
  marked: boolean;
}

/** The text in plain and marked pieces, with every match of every term marked. */
export function highlight(text: string, terms: string[]): Segment[] {
  const segments: Segment[] = [];
  let cursor = 0;
  for (const [from, to] of matchRanges(fold(text), terms)) {
    // Terms can overlap ("rust" and "rus"); only mark what isn't marked yet.
    if (to <= cursor) continue;
    const start = Math.max(from, cursor);
    if (start > cursor) segments.push({ text: text.slice(cursor, start), marked: false });
    segments.push({ text: text.slice(start, to), marked: true });
    cursor = to;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), marked: false });
  return segments;
}

/**
 * Where each term occurs, by where it starts. A single letter only counts at the start of a word,
 * or typing "r" would mark every r on screen.
 */
function matchRanges(folded: string, terms: string[]): [from: number, to: number][] {
  const ranges: [number, number][] = [];
  for (const term of terms) {
    for (let at = folded.indexOf(term); at >= 0; at = folded.indexOf(term, at + term.length)) {
      if (term.length === 1 && at > 0 && /[\p{L}\p{N}]/u.test(folded[at - 1]!)) continue;
      ranges.push([at, at + term.length]);
    }
  }
  return ranges.sort((a, b) => a[0] - b[0]);
}

/**
 * About `length` characters of text around the first match, cut at word boundaries. If the match is
 * within `lead` characters of the start, it starts at the start.
 */
export function excerpt(text: string, terms: string[], length: number, lead = 40): string {
  const at = firstMatch(fold(text), terms);
  if (at < lead) return cutAtWord(text, length);
  const start = text.lastIndexOf(' ', at - lead) + 1;
  return `…${cutAtWord(text.slice(start), length)}`;
}

/** -1 when no term matches. */
function firstMatch(folded: string, terms: string[]): number {
  const positions = terms.map((term) => folded.indexOf(term)).filter((at) => at >= 0);
  return positions.length ? Math.min(...positions) : -1;
}

function cutAtWord(text: string, length: number): string {
  if (text.length <= length) return text;
  return `${text.slice(0, length).replace(/\s+\S*$/, '')}…`;
}
