const ASCII = /^[\x00-\x7f]*$/;
const COMBINING_MARKS = /[\u0300-\u036f]/g;

/**
 * Lower case without accents, so "é" finds "e". It keeps one character for one, so a position in the
 * folded text is the same position in the original, which is what highlighting relies on.
 */
export function fold(text: string): string {
  // Nearly all text on the site is plain ASCII, and this runs over every post on every keystroke.
  if (ASCII.test(text)) return text.toLowerCase();
  return text.replace(/./gsu, foldCharacter);
}

function foldCharacter(character: string): string {
  const plain = character.normalize('NFKD').replace(COMBINING_MARKS, '').toLowerCase();
  // A few characters turn into two (the "ﬁ" ligature, say); those stay as they are.
  return plain.length === character.length ? plain : character;
}

/** The words of a query, folded. */
export function toTerms(query: string): string[] {
  return fold(query).split(/\s+/).filter(Boolean);
}
