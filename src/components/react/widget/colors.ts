/**
 * Colours for things that need telling apart (batches, fields, steps), in order. All cool or
 * muted, away from the gold-to-indigo area colours and the violet accent, because on this site a
 * warm or violet colour means an area or a link. All dark enough that `inkOn` puts white on every
 * one, so labels on them don't flip between black and white.
 */
// Five, so no two are near each other: a sixth cool colour would be a second teal or blue.
export const SERIES_COLORS = ['#25766c', '#3c6fd1', '#66722e', '#8b6f55', '#5f6b7a'] as const;

/**
 * The text colour for a label on top of `color`: near-black on light colours, white on dark ones.
 * The same rule as `--on-fill` in global.css (use `text-on-fill` on top of `bg-fill`).
 */
export const inkOn = (color: string) => `oklch(from ${color} clamp(0.18, (0.575 - l) * 1000, 1) 0 0)`;
