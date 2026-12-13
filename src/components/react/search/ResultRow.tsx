import { Command } from 'cmdk';
import {
  ArrowUpRight,
  AtSign,
  BookOpen,
  Check,
  Clock,
  Copy,
  CornerDownLeft,
  FileText,
  FolderGit2,
  Hash,
  Moon,
  NotebookPen,
  Rss,
  type LucideIcon,
} from 'lucide-react';
import {
  excerpt,
  hrefOf,
  isExternal,
  rowId,
  type ActionId,
  type AreaResult,
  type GroupId,
  type PostDoc,
  type Result,
} from '@/lib/search';
import { brandPaths } from '@/lib/brands';
import { Highlight } from './Highlight';
import { Swatch } from './Swatch';
import { countOf } from './plural';

interface Props {
  group: GroupId;
  result: Result;
  terms: string[];
  onOpen: (result: Result) => void;
}

export function ResultRow({ group, result, terms, onOpen }: Props) {
  const href = hrefOf(result);
  return (
    <Command.Item value={rowId(group, result)} onSelect={() => onOpen(result)} className="cmd-item">
      <span className="cmd-icon">
        <RowIcon group={group} result={result} />
      </span>
      <span className="min-w-0 grow">
        <span className="cmd-title block truncate text-ink">
          <Highlight text={titleOf(result)} terms={terms} />
        </span>
        <Subtitle result={result} terms={terms} />
      </span>
      <Meta result={result} />
      {href && isExternal(href) && <ArrowUpRight size={14} className="flex-none text-mute" />}
    </Command.Item>
  );
}

/** An action shows its confirmation ("Copied") for a moment after it runs. */
const titleOf = (result: Result) => (result.kind === 'action' && result.confirmation) || result.title;

/* --------------------------------------------------------------------- icon */

const ICON_SIZE = 15;

const POST_ICONS: Record<PostDoc['kind'], LucideIcon> = {
  Post: FileText,
  Note: NotebookPen,
  Reference: BookOpen,
};

const ACTION_ICONS: Record<ActionId, LucideIcon> = {
  theme: Moon,
  email: Copy,
};

/** A recent item gets a clock whatever it is, and an area its colour rather than an icon. */
function RowIcon({ group, result }: { group: GroupId; result: Result }) {
  if (group === 'recent') return <Clock size={ICON_SIZE} />;
  if (result.kind === 'area') return <Swatch domain={result.doc.domain} />;
  // GitHub, X and Discord get their marks, as on the home page.
  const brand = result.kind === 'link' && !result.feed && brandPaths[result.title.toLowerCase() as keyof typeof brandPaths];
  if (brand)
    return (
      <svg width={ICON_SIZE - 1} height={ICON_SIZE - 1} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d={brand} />
      </svg>
    );
  const Icon = iconOf(result);
  return <Icon size={ICON_SIZE} />;
}

function iconOf(result: Exclude<Result, AreaResult>): LucideIcon {
  switch (result.kind) {
    case 'page':
      return CornerDownLeft;
    case 'post':
      return POST_ICONS[result.doc.kind];
    case 'section':
      return Hash;
    case 'project':
      return FolderGit2;
    case 'action':
      return result.confirmation ? Check : ACTION_ICONS[result.action];
    case 'link':
      return result.feed ? Rss : AtSign;
  }
}

/* ----------------------------------------------------------------- subtitle */

function Subtitle({ result, terms }: { result: Result; terms: string[] }) {
  const text = subtitleOf(result, terms);
  if (!text) return null;
  // Under a section it's the post the section is in: context, not a match.
  const marked = result.kind === 'section' ? [] : terms;
  return (
    <span className="block truncate text-sm text-mute">
      <Highlight text={text} terms={marked} />
    </span>
  );
}

function subtitleOf(result: Result, terms: string[]): string | undefined {
  switch (result.kind) {
    case 'section':
      return result.doc.title;
    case 'post':
      return result.section && excerpt(result.section.text, terms, 110, 14);
    case 'project':
      return result.doc.text;
    default:
      return undefined;
  }
}

/* --------------------------------------------------------------------- meta */

/** The bit of data on the right of a row. */
function Meta({ result }: { result: Result }) {
  switch (result.kind) {
    case 'post':
    case 'section':
      return <span className="cmd-meta">{result.doc.kind.toLowerCase()}</span>;
    case 'project':
      return (
        <span className="cmd-meta">
          {result.doc.language && <span className="font-mono text-2xs">{result.doc.language}</span>}
        </span>
      );
    case 'area':
      return <span className="cmd-meta">{countOf(result.doc.projects.length, 'project')}</span>;
    case 'action':
      return result.detail ? <span className="cmd-meta font-mono text-2xs max-sm:hidden">{result.detail}</span> : null;
    default:
      return null;
  }
}
