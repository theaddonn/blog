import { useEffect, useMemo, useRef, useState } from 'react';
import { Command } from 'cmdk';
import { navigate } from 'astro:transitions/client';
import { Search } from 'lucide-react';
import {
  browseGroups,
  countByScope,
  countResults,
  GROUP_HEADINGS,
  groupRanked,
  isExternal,
  nextScope,
  search,
  toRows,
  toTerms,
  type Result,
  type Scope,
} from '@/lib/search';
import { EmptyState } from './search/EmptyState';
import { Footer } from './search/Footer';
import { Preview } from './search/Preview';
import { ResultRow } from './search/ResultRow';
import { ScopeTabs } from './search/ScopeTabs';
import { useCommands } from './search/useCommands';
import { useMenuShortcuts } from './search/useMenuShortcuts';
import { track } from '@/lib/stats/track';
import { useRecent } from './search/useRecent';
import { useSearchIndex } from './search/useSearchIndex';
import { showArea } from '@/lib/events';

interface Props {
  indexUrl: string;
  homeUrl: string;
  rssUrl: string;
  email: string;
  links: { label: string; href: string }[];
}

/**
 * The search menu. It lists recent things, the latest writing, the areas and the pages while the box is
 * empty, and ranked results by group once something is typed, with a preview of the selected one.
 */
export default function CommandMenu({ indexUrl, homeUrl, rssUrl, email, links }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<Scope>('all');
  const [selectedId, setSelectedId] = useState('');
  const list = useRef<HTMLDivElement>(null);
  // Whatever had focus before the menu opened gets it back when it closes, so Tab carries on from there.
  const returnFocus = useRef<HTMLElement | null>(null);

  const { docs, failed, load } = useSearchIndex(indexUrl, open);
  const [recent, remember] = useRecent(open);
  const { commands, run } = useCommands({ email, rssUrl, links });
  useMenuShortcuts(setOpen, setQuery);

  const terms = useMemo(() => toTerms(query), [query]);
  const searching = terms.length > 0 && docs !== null;
  // Everything that matches, before the filter is applied, so the filter buttons can show their counts.
  const ranked = useMemo(() => (searching ? search(docs, commands, terms) : []), [searching, docs, commands, terms]);
  const counts = useMemo(() => countByScope(ranked), [ranked]);
  const groups = useMemo(
    () => (terms.length ? groupRanked(ranked, scope) : browseGroups(docs ?? [], commands, recent, scope)),
    [terms, ranked, scope, docs, commands, recent],
  );
  const rows = useMemo(() => toRows(groups), [groups]);
  const selected = rows.find((row) => row.id === selectedId) ?? rows[0];

  // Phone keyboards cover the page without shrinking it, so the list is sized to what's left above one.
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!open || !viewport) return;
    const update = () => document.documentElement.style.setProperty('--vvh', `${viewport.height}px`);
    update();
    viewport.addEventListener('resize', update);
    return () => viewport.removeEventListener('resize', update);
  }, [open]);

  useEffect(() => {
    if (open) {
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      return;
    }
    const target = returnFocus.current;
    returnFocus.current = null;
    // After the dialog has let go of focus.
    if (target?.isConnected) requestAnimationFrame(() => target.focus({ preventScroll: true }));
  }, [open]);

  // Only a list that runs past its height fades out at the bottom (search.css); a short one ends cleanly.
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      const element = list.current;
      if (!element) return;
      element.toggleAttribute('data-overflows', element.scrollHeight > element.clientHeight + 1);
    });
    return () => cancelAnimationFrame(frame);
  }, [open, rows]);

  // A new query or filter starts at the top.
  useEffect(() => {
    setSelectedId(rows[0]?.id ?? '');
    list.current?.scrollTo({ top: 0 });
  }, [query, scope, docs]);

  // What was searched for goes to the statistics once, when the menu is done with: the words as they
  // stood then, and whether they led anywhere. What nobody finds is what is worth writing.
  const noted = useRef(false);
  const note = (outcome: 'search' | 'search-left' | 'search-none') => {
    const words = query.replace(/[^\p{L}\p{N} .,:;'’()\-–/+#%&_]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (words && !noted.current) track(outcome, words);
    noted.current = true;
  };

  const close = () => {
    if (searching) note(ranked.length ? 'search-left' : 'search-none');
    noted.current = false;
    setOpen(false);
    setQuery('');
    setScope('all');
  };

  const openResult = (result: Result) => {
    note('search');
    if (result.kind === 'action') {
      noted.current = false;
      return run(result.action);
    }
    // A section is remembered as its post, since Recent lists whole posts.
    remember(result.kind === 'section' ? result.doc.key : result.key);
    close();
    if (isExternal(result.href)) window.open(result.href, '_blank', 'noopener');
    else if (result.kind === 'area' && isSamePage(homeUrl)) showArea(result.doc.domain);
    else navigate(result.href);
  };

  return (
    <Command.Dialog
      open={open}
      onOpenChange={(isOpen) => (isOpen ? setOpen(true) : close())}
      label="Search"
      overlayClassName="cmd-overlay"
      contentClassName="cmd-content"
      shouldFilter={false}
      value={selected?.id ?? ''}
      onValueChange={setSelectedId}
      loop
      onKeyDown={(event) => {
        if (event.key !== 'Tab') return;
        event.preventDefault();
        setScope(nextScope(scope, event.shiftKey ? -1 : 1, searching ? counts : undefined));
      }}
    >
      <div className="flex items-center gap-3 px-4">
        <Search size={17} className="flex-none text-mute" strokeWidth={2} />
        <Command.Input
          value={query}
          onValueChange={setQuery}
          // The dialog selects what is in the field when it opens. Opened with something typed on the
          // way (client-wanted.ts), the next letter would replace it: the caret goes to its end.
          onFocus={(event) => {
            const field = event.currentTarget;
            queueMicrotask(() => field.setSelectionRange(field.value.length, field.value.length));
          }}
          placeholder="search writing, projects, areas…"
          className="h-14 w-full bg-transparent text-base text-ink outline-none placeholder:text-mute"
        />
        <kbd className="max-sm:hidden">esc</kbd>
        {/* No escape key on a phone. */}
        <button type="button" className="tap text-sm text-mute hover:text-ink sm:hidden" onClick={close}>
          close
        </button>
      </div>

      <ScopeTabs scope={scope} onChange={setScope} counts={searching ? counts : undefined} />

      <div className="cmd-body" data-empty={!selected || undefined}>
        <Command.List ref={list} className="cmd-list" label="Results">
          {failed ? (
            <p className="px-4 py-10 text-center text-sm text-mute">
              the index didn't load.{' '}
              <button type="button" className="link" onClick={load}>
                try again
              </button>
            </p>
          ) : docs === null ? (
            <Command.Loading className="px-4 py-10 text-center text-sm text-mute">loading the index…</Command.Loading>
          ) : (
            <EmptyState
              query={query}
              everywhere={counts.all}
              onShowEverything={scope === 'all' ? undefined : () => setScope('all')}
            />
          )}
          {groups.map((group) => (
            <Command.Group key={group.id} heading={GROUP_HEADINGS[group.id]}>
              {group.results.map((result) => (
                <ResultRow key={result.key} group={group.id} result={result} terms={terms} onOpen={openResult} />
              ))}
            </Command.Group>
          ))}
        </Command.List>
        <Preview result={selected?.result} terms={terms} onOpen={openResult} />
      </div>

      <Footer resultCount={searching ? countResults(groups) : undefined} />
    </Command.Dialog>
  );
}

/** Whether we're on the page at this URL, give or take a trailing slash. */
const isSamePage = (url: string) => location.pathname.replace(/\/$/, '') === url.replace(/\/$/, '');

