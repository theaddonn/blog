import { useEffect, type Dispatch, type SetStateAction } from 'react';
import { onOpenSearch, searchReady } from '@/lib/events';
import { isMenuShortcut } from '@/lib/search/shortcut';

/**
 * `/` or Ctrl/⌘ K toggles the menu, anywhere on the page. The header's search field opens it with
 * `openSearch()`.
 */
export function useMenuShortcuts(setOpen: Dispatch<SetStateAction<boolean>>, setQuery: Dispatch<SetStateAction<string>>) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isMenuShortcut(event)) return;
      event.preventDefault();
      setOpen((isOpen) => !isOpen);
    };
    document.addEventListener('keydown', onKeyDown);
    const stopListening = onOpenSearch((typed) => {
      setOpen(true);
      if (typed) setQuery(typed);
    });
    searchReady();
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      stopListening();
    };
  }, [setOpen, setQuery]);
}
