/** The shape of `/search.json`, the index the command menu searches. */

import type { DomainId } from '@/data/domains';
import type { kindLabel } from '@/lib/site';

/** A stretch of a post between two headings. The first one, before any heading, has neither heading nor id. */
export interface SearchSection {
  heading?: string;
  id?: string;
  text: string;
}

/** A section that can be linked to, because it has a heading with an anchor. */
export type LinkedSection = Required<SearchSection>;

interface Doc {
  key: string;
  title: string;
  href: string;
  text: string;
}

export interface PageDoc extends Doc {
  type: 'page';
}

export interface PostDoc extends Doc {
  type: 'post';
  kind: (typeof kindLabel)[keyof typeof kindLabel];
  date: string;
  minutes: number;
  domain: DomainId;
  tags: string[];
  sections: SearchSection[];
}

export interface ProjectDoc extends Doc {
  type: 'project';
  repo: string;
  domain: DomainId;
  language?: string;
  stars: number;
}

export interface AreaDoc extends Doc {
  type: 'area';
  domain: DomainId;
  /** Names of the projects in the area. */
  projects: string[];
}

export type SearchDoc = PageDoc | PostDoc | ProjectDoc | AreaDoc;

export const isLinked = (section: SearchSection): section is LinkedSection => !!section.heading && !!section.id;
