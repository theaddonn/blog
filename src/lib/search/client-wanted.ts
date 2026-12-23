/**
 * `client:wanted`: when the search menu's scripts are fetched. Not with the page, and not once it is
 * idle either: the menu is the only thing on most pages that needs React, and a visit without a search
 * has no use for it. They are fetched when the pointer or the keyboard reaches the search field, which
 * is a moment before it is pressed, or with the shortcut. A menu asked for before it is there opens as
 * soon as it is, with what was typed in the meantime.
 *
 * Astro puts this script in the page itself, so it is listening before any of the page's other
 * scripts are there, and shares nothing with them but events.
 */
import type { ClientDirective } from 'astro';
import { onSearchReady } from '../events';
import { notice } from '../notice';
import { isMenuShortcut, isTyping, onSearchField, searchField } from './shortcut';

let menu: HTMLElement | undefined;

const wanted: ClientDirective = (load, _options, island) => {
  // The menu stays from one page to the next. Astro starts the one each new page brings too, before
  // it puts the first back in its place; all that is of use from it is where the scripts are now,
  // which changes when the site is deployed.
  if (menu) {
    for (const name of ['component-url', 'renderer-url']) menu.setAttribute(name, island.getAttribute(name)!);
    return;
  }
  menu = island;

  let coming: Promise<void> | undefined;
  let asked = false;
  let typed = '';
  let failures = 0;

  const ask = (is: boolean) => {
    asked = is;
    if (!is) typed = '';
    searchField()?.setAttribute('aria-busy', String(is));
  };
  const giveUp = () => {
    coming = undefined;
    if (!asked) return;
    ask(false);
    // A second time is more than a bad moment: a deploy may have taken the scripts away, and some
    // browsers don't fetch again what failed once.
    const action = failures++ ? { label: 'reload the page', run: () => location.reload() } : { label: 'try again', run: open };
    notice("search didn't load", { action });
  };
  const fetchMenu = () => {
    coming ??= load()
      .then((hydrate) => hydrate())
      // Astro keeps a failed fetch to itself and hands over nothing to start: the island is then
      // still as the server sent it.
      .then(() => {
        if (island.hasAttribute('ssr')) giveUp();
      }, giveUp);
  };
  const open = () => {
    ask(true);
    fetchMenu();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (!asked || event.metaKey || event.ctrlKey || event.altKey) {
      if (!isMenuShortcut(event)) return;
      event.preventDefault();
      open();
      return;
    }
    // Asked for and not here yet: what is typed now is the search, unless it goes into another field.
    if (isTyping(event.target)) return ask(false);
    if (event.key === 'Escape') ask(false);
    else if (event.key === 'Backspace') typed = typed.slice(0, -1);
    else if (event.key.length === 1) typed += event.key;
    // Enter would follow whatever link has the focus.
    else if (event.key !== 'Enter') return;
    event.preventDefault();
  };

  const waiting = new AbortController();
  const { signal } = waiting;
  for (const kind of ['pointerover', 'focusin']) document.addEventListener(kind, (event) => onSearchField(event) && fetchMenu(), { passive: true, signal });
  document.addEventListener('click', (event) => onSearchField(event) && open(), { signal });
  document.addEventListener('keydown', onKeyDown, { signal });
  // Going to another page instead.
  document.addEventListener('astro:before-preparation', () => ask(false), { signal });

  // From here on the menu listens for itself (useMenuShortcuts.ts).
  onSearchReady((openWith) => {
    waiting.abort();
    if (asked) openWith(typed);
    ask(false);
  });
};

export default wanted;
