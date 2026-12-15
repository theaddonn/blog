/**
 * Colours for things that need telling apart (batches, fields, steps), in order: five of the site's
 * area colours, indigo first. Their values are the `--series-*` tokens in global.css, so the set is
 * changed in one place and follows the theme. Some are light (orange, gold), so text on one always
 * gets its colour from `inkOn`.
 */
export const SERIES_COLORS = ['var(--series-1)', 'var(--series-2)', 'var(--series-3)', 'var(--series-4)', 'var(--series-5)'] as const;

/**
 * The text colour for a label on top of `color`: black on light colours, white on dark ones. Black,
 * not the page's near-black: on the mid-tones (pink, the dark page's indigo) that is the difference
 * between passing and failing 4.5:1.
 * The same rule as `--on-fill` in global.css (use `text-on-fill` on top of `bg-fill`).
 */
export const inkOn = (color: string) => `oklch(from ${color} clamp(0, (0.575 - l) * 1000, 1) 0 0)`;
