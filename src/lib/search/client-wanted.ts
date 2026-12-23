/**
 * `client:wanted`: when the search menu's scripts are fetched. Not with the page, and not once it is
 * idle either: the menu is the only thing on most pages that needs React, and most visits never open
 * it. They are fetched when the pointer or the keyboard reaches the search field, which is a moment
 * before it is pressed, or with the shortcut. A menu asked for before it is there opens as soon as
 * it is, with what was typed in the meantime.
 *
 * Astro puts this script in the page itself, on its own, so it shares nothing with the page's other
 * scripts but events. The menu stays on the page from one page to the next. Each new page brings
 * another, which Astro starts too before it puts the first one back in its place: only the first
 * one ever started counts.
 */
import type { ClientDirective } from 'astro';
import { onOpenSearch, onSearchReady, openSearch } from '../events';
import { notice } from '../notice';
import { isMenuShortcut } from './shortcut';

const FIELD = '[data-command-open]';

let started = false;

const wanted: ClientDirective = (load, _options, island) => {
  if (started) return;
  started = true;

  let coming: Promise<void> | undefined;
  let opening = false;
  let typed = '';
  const busy = (is: boolean) => document.querySelector(FIELD)?.toggleAttribute('data-busy', is);

  const giveUp = () => {
    if (opening) notice("search didn't load, try again");
    coming = undefined;
    opening = false;
    typed = '';
    busy(false);
  };
  const fetchMenu = () => {
    coming ??= load()
      .then((hydrate) => hydrate())
      // Astro keeps a failed fetch to itself and hands over nothing to start: the island is then
      // still as the server sent it, and the next try starts over.
      .then(() => {
        if (island.hasAttribute('ssr')) giveUp();
      }, giveUp);
  };
  const open = () => {
    opening = true;
    busy(true);
    fetchMenu();
  };

  const near = (event: Event) => {
    if (event.target instanceof Element && event.target.closest(FIELD)) fetchMenu();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    // Asked for and not here yet: what is typed now is the search.
    if (opening && !event.metaKey && !event.ctrlKey && !event.altKey) {
      if (event.key === 'Escape') {
        opening = false;
        typed = '';
        busy(false);
      } else if (event.key === 'Backspace') typed = typed.slice(0, -1);
      else if (event.key.length === 1) typed += event.key;
      else return;
      event.preventDefault();
      return;
    }
    if (!isMenuShortcut(event)) return;
    event.preventDefault();
    open();
  };

  const NEAR = ['pointerover', 'pointerdown', 'focusin'] as const;
  for (const kind of NEAR) document.addEventListener(kind, near, { passive: true });
  document.addEventListener('keydown', onKeyDown);
  const stopListening = onOpenSearch(open);

  // From here on the menu listens for itself (useMenuShortcuts.ts).
  const stopWaiting = onSearchReady(() => {
    stopWaiting();
    stopListening();
    for (const kind of NEAR) document.removeEventListener(kind, near);
    document.removeEventListener('keydown', onKeyDown);
    busy(false);
    if (opening) openSearch(typed);
  });
};

export default wanted;
