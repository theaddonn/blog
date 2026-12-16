/** 2026-12-12. Dates are shown this way everywhere, which is also what `<time datetime>` wants. */
export const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/** 981234 → "981k", 1234567 → "1.2M". Rounds down, so the number never overstates. */
export function compact(n: number): string {
  if (n >= 1_000_000) return `${Math.floor(n / 100_000) / 10}M`;
  if (n >= 10_000) return `${Math.floor(n / 1000)}k`;
  if (n >= 1000) return `${Math.floor(n / 100) / 10}k`;
  return String(n);
}

/** A post's views are shown from here up: a "3" beside a long write-up says nobody reads it, which a young counter can't know. */
export const VIEWS_SHOWN_FROM = 10;
