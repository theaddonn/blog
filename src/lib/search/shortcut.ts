/** `/` or Ctrl/⌘ K: what opens the search menu, anywhere on the page. */
export function isMenuShortcut(event: KeyboardEvent): boolean {
  const withModifier = event.metaKey || event.ctrlKey;
  if (withModifier) return event.key.toLowerCase() === 'k';
  // A "/" typed into a field (including the menu's own) is just a slash.
  return event.key === '/' && !isTyping(event.target);
}

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && target.closest('input, textarea, [contenteditable="true"]') !== null;
