/**
 * Colours for things that need telling apart (batches, fields, steps), in order.
 * Checked as a categorical set in both themes. Put text on them with `inkOn`.
 */
export const SERIES_COLORS = ['#ee7f3b', '#6a45a8', '#cf4470', '#2f8f83', '#c9a227', '#3c6fd1'] as const;

/**
 * The text colour for a label on top of `color`: near-black on light colours, white on dark ones.
 * The same rule as `--on-fill` in global.css (use `text-on-fill` on top of `bg-fill`).
 */
export const inkOn = (color: string) => `oklch(from ${color} clamp(0.18, (0.575 - l) * 1000, 1) 0 0)`;
