import { useEffect, type Dispatch, type SetStateAction } from 'react';
import { searchReady } from '@/lib/events';
import { isMenuShortcut, onSearchField } from '@/lib/search/shortcut';

/** `/` or Ctrl/⌘ K toggles the menu, anywhere on the page. The header's search field opens it. */
export function useMenuShortcuts(setOpen: Dispatch<SetStateAction<boolean>>, setQuery: Dispatch<SetStateAction<string>>) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isMenuShortcut(event)) return;
      event.preventDefault();
      setOpen((isOpen) => !isOpen);
    };
    const onClick = (event: MouseEvent) => {
      if (onSearchField(event)) setOpen(true);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('click', onClick);
    searchReady((typed) => {
      setQuery(typed);
      setOpen(true);
    });
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('click', onClick);
    };
  }, [setOpen, setQuery]);
}
