import { useEffect, type Dispatch, type SetStateAction } from 'react';
import { onOpenSearch } from '@/lib/events';

/**
 * `/` or Ctrl/⌘ K toggles the menu, anywhere on the page. The header's search field opens it with
 * `openSearch()`.
 */
export function useMenuShortcuts(setOpen: Dispatch<SetStateAction<boolean>>) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isMenuShortcut(event)) return;
      event.preventDefault();
      setOpen((isOpen) => !isOpen);
    };
    document.addEventListener('keydown', onKeyDown);
    const stopListening = onOpenSearch(() => setOpen(true));
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      stopListening();
    };
  }, [setOpen]);
}

function isMenuShortcut(event: KeyboardEvent): boolean {
  const withModifier = event.metaKey || event.ctrlKey;
  if (withModifier) return event.key.toLowerCase() === 'k';
  // A "/" typed into a field (including the menu's own) is just a slash.
  return event.key === '/' && !isTyping(event.target);
}

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && target.closest('input, textarea, [contenteditable="true"]') !== null;
