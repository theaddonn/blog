/** A piece of folded text to search in, and how much a match in it counts for. */
export type Field = [text: string, weight: number];

const MATCH_AT_START = 3;
const MATCH_AT_WORD_START = 2;
const MATCH_ANYWHERE = 1;
/** Less than a real match anywhere in the title. */
const TYPO_IN_TITLE = 6;

/**
 * How well a query matches. Every term has to match somewhere, or the score is 0. Each term counts for
 * the best field it hits, so a title match beats a tag, which beats a line in the body. A term that hits
 * nothing can still match the title with a typo in it.
 */
export function scoreFields(terms: string[], fields: Field[], title = ''): number {
  let total = 0;
  for (const term of terms) {
    const best = bestFieldScore(term, fields) || (matchesWithTypo(title, term) ? TYPO_IN_TITLE : 0);
    if (!best) return 0;
    total += best;
  }
  return total;
}

function bestFieldScore(term: string, fields: Field[]): number {
  return Math.max(0, ...fields.map(([text, weight]) => matchStrength(text, term) * weight));
}

function matchStrength(text: string, term: string): number {
  const at = text.indexOf(term);
  if (at < 0) return 0;
  if (at === 0) return MATCH_AT_START;
  return startsAWord(text, term) ? MATCH_AT_WORD_START : MATCH_ANYWHERE;
}

function startsAWord(text: string, term: string): boolean {
  return new RegExp(`(^|[^a-z0-9])${escapeRegExp(term)}`).test(text);
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The letters of the term in order, within the last three term-lengths of the text, which forgives a
 * typo or a skipped letter ("netwrk" for "networking"). Short terms would match almost anything this way.
 */
function matchesWithTypo(text: string, term: string): boolean {
  if (term.length < 3) return false;
  let matched = 0;
  let first = -1;
  for (let i = 0; i < text.length && matched < term.length; i++) {
    if (text[i] !== term[matched]) continue;
    if (first < 0) first = i;
    matched++;
  }
  return matched === term.length && text.length - first < term.length * 3;
}
