/**
 * The few things one part of the page asks of another, sent as window events so the parts don't need to
 * know about each other: the drawing and the search menu ask the home page to show an area of the work
 * list, and the header asks the search menu to open.
 */

const SHOW_AREA = 'area:select';
const OPEN_SEARCH = 'command-menu:open';

/** Scroll the work list to an area and mark it for a moment. Only the home page listens. */
export function showArea(area: string): void {
  window.dispatchEvent(new CustomEvent(SHOW_AREA, { detail: area }));
}

export function onShowArea(handler: (area: string) => void): () => void {
  const listener = (event: Event) => handler((event as CustomEvent<string>).detail);
  window.addEventListener(SHOW_AREA, listener);
  return () => window.removeEventListener(SHOW_AREA, listener);
}

export function openSearch(): void {
  window.dispatchEvent(new Event(OPEN_SEARCH));
}

export function onOpenSearch(handler: () => void): () => void {
  window.addEventListener(OPEN_SEARCH, handler);
  return () => window.removeEventListener(OPEN_SEARCH, handler);
}
