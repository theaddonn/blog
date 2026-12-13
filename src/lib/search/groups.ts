import { docResult, type CommandResult, type Kind, type Result } from './results';
import type { SearchDoc } from './types';

/** The filters above the list. Tab cycles through them in this order. */
export const SCOPES = ['all', 'writing', 'projects', 'areas'] as const;
export type Scope = (typeof SCOPES)[number];

/** Results are listed in groups of one kind, plus the recently opened ones. */
export type GroupId = Kind | 'recent';
export interface Group {
  id: GroupId;
  results: Result[];
}

export const GROUP_HEADINGS: Record<GroupId, string> = {
  recent: 'recent',
  page: 'pages',
  post: 'writing',
  // Named as part of writing: its filter counts them too.
  section: 'sections in writing',
  project: 'projects',
  area: 'areas',
  action: 'actions',
  link: 'elsewhere',
};

const KINDS_IN_SCOPE: Record<Scope, Kind[]> = {
  all: ['page', 'post', 'section', 'project', 'area', 'action', 'link'],
  writing: ['post', 'section'],
  projects: ['project'],
  areas: ['area'],
};

/** What a filter lists before anything is typed. */
const BROWSED_TYPE: Record<Exclude<Scope, 'all'>, SearchDoc['type']> = {
  writing: 'post',
  projects: 'project',
  areas: 'area',
};

// Long posts have a lot of headings, and they'd push everything else out of view.
const MAX_SECTIONS = 4;
const MAX_PER_GROUP = 12;
const LATEST_POSTS = 4;

/** Results in groups, in the order of each group's best hit, so the strongest match is always first. */
export function groupRanked(ranked: Result[], scope: Scope): Group[] {
  const groups = new Map<Kind, Result[]>();
  for (const result of ranked) {
    if (!KINDS_IN_SCOPE[scope].includes(result.kind)) continue;
    const group = groups.get(result.kind) ?? [];
    if (group.length < (result.kind === 'section' ? MAX_SECTIONS : MAX_PER_GROUP)) group.push(result);
    groups.set(result.kind, group);
  }
  return [...groups].map(([id, results]) => ({ id, results }));
}

/** How many results each filter would show, for the numbers on the filter buttons. */
export function countByScope(ranked: Result[]): Record<Scope, number> {
  const counts: Record<Scope, number> = { all: 0, writing: 0, projects: 0, areas: 0 };
  for (const scope of SCOPES) counts[scope] = countResults(groupRanked(ranked, scope));
  return counts;
}

export const countResults = (groups: Group[]) => groups.reduce((total, group) => total + group.results.length, 0);

/** What the menu lists while the search box is empty. */
export function browseGroups(docs: SearchDoc[], commands: CommandResult[], recentKeys: string[], scope: Scope): Group[] {
  const groups: Group[] =
    scope === 'all'
      ? overview(docs, commands, recentKeys)
      : [{ id: BROWSED_TYPE[scope], results: docsOfType(docs, BROWSED_TYPE[scope]) }];
  return groups.filter((group) => group.results.length > 0);
}

function overview(docs: SearchDoc[], commands: CommandResult[], recentKeys: string[]): Group[] {
  return [
    { id: 'recent', results: recentDocs(docs, recentKeys) },
    { id: 'post', results: docsOfType(docs, 'post').slice(0, LATEST_POSTS) },
    { id: 'area', results: docsOfType(docs, 'area') },
    { id: 'page', results: docsOfType(docs, 'page') },
    { id: 'action', results: commands.filter((command) => command.kind === 'action') },
    { id: 'link', results: commands.filter((command) => command.kind === 'link') },
  ];
}

const docsOfType = (docs: SearchDoc[], type: SearchDoc['type']) =>
  docs.filter((doc) => doc.type === type).map((doc) => docResult(doc));

/** Keys of things no longer in the index (a renamed post, say) are skipped. */
function recentDocs(docs: SearchDoc[], recentKeys: string[]): Result[] {
  const byKey = new Map(docs.map((doc) => [doc.key, doc]));
  return recentKeys.flatMap((key) => {
    const doc = byKey.get(key);
    return doc ? [docResult(doc)] : [];
  });
}

/** A result can be listed twice (under Recent and its own group), so a row's id includes the group. */
export const rowId = (group: GroupId, result: Result) => `${group}:${result.key}`;

/** Every row in list order, for keeping track of which one is selected. */
export const toRows = (groups: Group[]) =>
  groups.flatMap((group) => group.results.map((result) => ({ id: rowId(group.id, result), result })));

/**
 * The filter after (or with a step of -1, before) this one, wrapping around. With `counts` (while
 * searching), filters with nothing in them are skipped.
 */
export function nextScope(scope: Scope, step: 1 | -1, counts?: Record<Scope, number>): Scope {
  let next = scope;
  for (let tries = 0; tries < SCOPES.length; tries++) {
    next = SCOPES[(SCOPES.indexOf(next) + step + SCOPES.length) % SCOPES.length]!;
    if (!counts || counts[next] > 0) return next;
  }
  return scope;
}
