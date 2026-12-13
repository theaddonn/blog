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

  const docs = useSearchIndex(indexUrl, open);
  const [recent, remember] = useRecent(open);
  const { commands, run } = useCommands({ email, rssUrl, links });
  useMenuShortcuts(setOpen);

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

  // A new query or filter starts at the top.
  useEffect(() => {
    setSelectedId(rows[0]?.id ?? '');
    list.current?.scrollTo({ top: 0 });
  }, [query, scope, docs]);

  const close = () => {
    setOpen(false);
    setQuery('');
    setScope('all');
  };

  const openResult = (result: Result) => {
    if (result.kind === 'action') return run(result.action);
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
        setScope(nextScope(scope, event.shiftKey ? -1 : 1));
      }}
    >
      <div className="flex items-center gap-3 px-4">
        <Search size={17} className="flex-none text-mute" strokeWidth={2} />
        <Command.Input
          value={query}
          onValueChange={setQuery}
          placeholder="Search writing, projects, areas…"
          className="h-14 w-full bg-transparent text-base text-ink outline-none placeholder:text-mute"
        />
        <kbd className="max-sm:hidden">esc</kbd>
      </div>

      <ScopeTabs scope={scope} onChange={setScope} counts={searching ? counts : undefined} />

      <div className="cmd-body">
        <Command.List ref={list} className="cmd-list">
          {docs === null ? (
            <Command.Loading className="px-4 py-10 text-center text-sm text-mute">Loading the index…</Command.Loading>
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

