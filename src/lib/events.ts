/**
 * The few things one part of the page asks of another, sent as window events so the parts don't need to
 * know about each other: the search menu asks the home page to show an area of the work list, the
 * header asks the search menu to open, and the menu says when it is there to be asked.
 */

const SHOW_AREA = 'area:select';
const OPEN_SEARCH = 'command-menu:open';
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

/** `typed` is what was typed while the menu was on its way. */
export function openSearch(typed = ''): void {
  window.dispatchEvent(new CustomEvent(OPEN_SEARCH, { detail: typed }));
}

export function onOpenSearch(handler: (typed: string) => void): () => void {
  const listener = (event: Event) => handler((event as CustomEvent<string>).detail);
  window.addEventListener(OPEN_SEARCH, listener);
  return () => window.removeEventListener(OPEN_SEARCH, listener);
}

/** The menu's scripts have arrived and it is listening (src/lib/search/client-wanted.ts waits for this). */
export function searchReady(): void {
  window.dispatchEvent(new Event(SEARCH_READY));
}

export function onSearchReady(handler: () => void): () => void {
  window.addEventListener(SEARCH_READY, handler);
  return () => window.removeEventListener(SEARCH_READY, handler);
}
