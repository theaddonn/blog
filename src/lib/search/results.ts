import { domains } from '@/data/domains';
import { fold } from './fold';
import { scoreFields } from './score';
import {
  isLinked,
  type AreaDoc,
  type LinkedSection,
  type PageDoc,
  type PostDoc,
  type ProjectDoc,
  type SearchDoc,
  type SearchSection,
} from './types';

interface Scored {
  key: string;
  title: string;
  score: number;
}

export interface PageResult extends Scored {
  kind: 'page';
  doc: PageDoc;
  href: string;
}
export interface PostResult extends Scored {
  kind: 'post';
  doc: PostDoc;
  href: string;
  /** Where in the post the match is, when it's in the body rather than the title or tags. */
  section?: SearchSection;
}
/** A heading inside a post that matched by itself. */
export interface SectionResult extends Scored {
  kind: 'section';
  doc: PostDoc;
  href: string;
  section: LinkedSection;
}
export interface ProjectResult extends Scored {
  kind: 'project';
  doc: ProjectDoc;
  href: string;
}
export interface AreaResult extends Scored {
  kind: 'area';
  doc: AreaDoc;
  href: string;
}
export type ActionId = 'theme' | 'email';
/** Something the menu does rather than somewhere it goes. */
export interface ActionResult extends Scored {
  kind: 'action';
  action: ActionId;
  /** Shown on the right of the row, like the address the email action copies. */
  detail?: string;
  /** Shown instead of the title for a moment after the action has run. */
  confirmation?: string;
}
export interface LinkResult extends Scored {
  kind: 'link';
  href: string;
  /** The site's own RSS feed, which gets its own icon. */
  feed: boolean;
}

/** The actions and links, which come from the page rather than the index. */
export type CommandResult = ActionResult | LinkResult;
export type Result = PageResult | PostResult | SectionResult | ProjectResult | AreaResult | CommandResult;
export type Kind = Result['kind'];

// Discounts, so a heading ranks below a post whose title matches just as well, a post found by its body
// ranks below one found by its title, and the menu's own actions and links come after the writing.
const SECTION_WEIGHT = 0.8;
const BODY_WEIGHT = 0.9;
const COMMAND_WEIGHT = 0.7;

/** Everything that matches the terms, strongest first. */
export function search(docs: SearchDoc[], commands: CommandResult[], terms: string[]): Result[] {
  return [...docs.flatMap((doc) => searchDoc(doc, terms)), ...searchCommands(commands, terms)].sort(
    (a, b) => b.score - a.score,
  );
}

export function docResult(doc: SearchDoc, score = 0): Result {
  const common = { key: doc.key, title: doc.title, href: doc.href, score };
  switch (doc.type) {
    case 'page':
      return { ...common, kind: 'page', doc };
    case 'post':
      return { ...common, kind: 'post', doc };
    case 'project':
      return { ...common, kind: 'project', doc };
    case 'area':
      return { ...common, kind: 'area', doc };
  }
}

export function sectionResult(post: PostDoc, section: LinkedSection, score = 0): SectionResult {
  return {
    kind: 'section',
    key: `section:${post.key}#${section.id}`,
    title: section.heading,
    href: anchorTo(post, section),
    doc: post,
    section,
    score,
  };
}

/** Where a result goes, if it goes anywhere. */
export const hrefOf = (result: Result): string | undefined => (result.kind === 'action' ? undefined : result.href);

/** Off this site, so opened in a new tab rather than navigated to. */
export const isExternal = (url: string) => /^(https?:|mailto:)/.test(url);

function searchDoc(doc: SearchDoc, terms: string[]): Result[] {
  if (doc.type === 'post') return searchPost(doc, terms);
  const title = fold(doc.title);
  const score = scoreFields(terms, [[title, 10], [fold(detailsOf(doc)), 4], [fold(doc.text), 3]], title);
  return score ? [docResult(doc, score)] : [];
}

/** Words that describe a page, project or area without being in its title or text. */
function detailsOf(doc: PageDoc | ProjectDoc | AreaDoc): string {
  switch (doc.type) {
    case 'page':
      return '';
    case 'project':
      return [doc.repo, doc.language, domains[doc.domain].name].join(' ');
    case 'area':
      return doc.projects.join(' ');
  }
}

/** The post itself, if anything in it matches, and each of its headings that matches by itself. */
function searchPost(post: PostDoc, terms: string[]): Result[] {
  const title = fold(post.title);
  const keywords = fold([post.kind, post.tags.join(' '), domains[post.domain].name].join(' '));
  const headScore = scoreFields(terms, [[title, 10], [keywords, 5], [fold(post.text), 3]], title);
  const best = bestSection(post.sections, terms);
  const score = Math.max(headScore, best ? best.score * BODY_WEIGHT : 0);

  const results: Result[] = matchingHeadings(post, terms);
  if (!score) return results;
  results.push({
    kind: 'post',
    key: post.key,
    title: post.title,
    // A post found only by its body opens at the part that matched.
    href: headScore || !best ? post.href : anchorTo(post, best.section),
    doc: post,
    section: best && headScore < best.score ? best.section : undefined,
    score,
  });
  return results;
}

/** The section holding the most of the query; the first one on a tie. */
function bestSection(sections: SearchSection[], terms: string[]) {
  let best: { section: SearchSection; score: number } | undefined;
  for (const section of sections) {
    const score = scoreFields(terms, [
      [fold(section.heading ?? ''), 4],
      [fold(section.text), 1],
    ]);
    if (score > (best?.score ?? 0)) best = { section, score };
  }
  return best;
}

function matchingHeadings(post: PostDoc, terms: string[]): SectionResult[] {
  return post.sections.filter(isLinked).flatMap((section) => {
    const score = scoreFields(terms, [[fold(section.heading), 8]]);
    return score ? [sectionResult(post, section, score * SECTION_WEIGHT)] : [];
  });
}

function searchCommands(commands: CommandResult[], terms: string[]): Result[] {
  return commands.flatMap((command) => {
    const title = fold(command.title);
    const score = scoreFields(terms, [[title, 6]], title);
    return score ? [{ ...command, score: score * COMMAND_WEIGHT }] : [];
  });
}

const anchorTo = (post: PostDoc, section: SearchSection) => (section.id ? `${post.href}#${section.id}` : post.href);
