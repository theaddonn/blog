/** What opens the search menu, on any page: the header's field, `/` or Ctrl/⌘ K. */

const FIELD = '[data-command-open]';

export const searchField = () => document.querySelector(FIELD);

export const onSearchField = (event: Event) => event.target instanceof Element && event.target.closest(FIELD) !== null;

export function isMenuShortcut(event: KeyboardEvent): boolean {
  const withModifier = event.metaKey || event.ctrlKey;
  if (withModifier) return event.key.toLowerCase() === 'k';
  // A "/" typed into a field (including the menu's own) is just a slash.
  return event.key === '/' && !isTyping(event.target);
}

export const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && target.closest('input, textarea, [contenteditable="true"]') !== null;
