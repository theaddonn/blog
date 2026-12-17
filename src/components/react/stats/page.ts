/**
 * The stats page is served with stricter rules for what may load (its own Content-Security-Policy),
 * and the browser takes those rules from the page it loaded in full. The site's router swaps pages
 * in place, so this page must only ever run in a document that was loaded at it.
 */

export const isStatsPath = (path: string) => path.startsWith('/stats');

/** Whether this document was loaded in full at the stats page, not swapped in from another page. */
export function loadedInFull(): boolean {
  const entry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  // Without timing to go by, trust it: refusing would leave the page blank.
  return entry ? isStatsPath(new URL(entry.name).pathname) : true;
}
