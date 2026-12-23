/**
 * The few things one part of the page asks of another, sent as window events so the parts don't need to
 * know about each other: the search menu asks the home page to show an area of the work list, and says
 * when its scripts have arrived.
 */

const SHOW_AREA = 'area:select';
const SEARCH_READY = 'command-menu:ready';

/** Scroll the work list to an area and mark it for a moment. Only the home page listens. */
export function showArea(area: string): void {
  window.dispatchEvent(new CustomEvent(SHOW_AREA, { detail: area }));
}

export function onShowArea(handler: (area: string) => void): () => void {
  const listener = (event: Event) => handler((event as CustomEvent<string>).detail);
  window.addEventListener(SHOW_AREA, listener);
  return () => window.removeEventListener(SHOW_AREA, listener);
}

/**
 * The search menu's scripts have arrived and it listens for itself from here on. `openWith` opens it,
 * with what was typed while it was on its way (src/lib/search/client-wanted.ts).
 */
export function searchReady(openWith: (typed: string) => void): void {
  window.dispatchEvent(new CustomEvent(SEARCH_READY, { detail: openWith }));
}

export function onSearchReady(handler: (openWith: (typed: string) => void) => void): void {
  window.addEventListener(SEARCH_READY, (event) => handler((event as CustomEvent<(typed: string) => void>).detail), { once: true });
}
