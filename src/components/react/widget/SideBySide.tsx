import { LABEL, QUIET, series, VALUE } from './parts';

/*
 * The same thing in two forms, matched group by group: source and the assembly it compiles to,
 * assembly and its decompilation, a config line and what it expands to. Listing's lines in two
 * columns, each group a band across both with a rule between groups; the groups the post talks
 * about carry Listing's bar. On a phone each group stacks, its left lines over its right ones, with
 * the form named beside each. A long line scrolls inside the figure. No JS.
 */

export interface MatchedGroup {
  /** The lines on the left, spaces kept. May be empty. */
  left: readonly string[];
  /** The lines they correspond to on the right. May be empty. */
  right: readonly string[];
  /** A few words about the group, at the right (under it on a phone). */
  note?: string;
  /** A series index: marks a group the post talks about with a bar and the sunken grey. */
  mark?: number;
}

interface SideBySideProps {
  /** What the two forms are and how they match, in words, for screen readers. */
  label: string;
  /** The left column's name, such as "C". */
  left: string;
  /** The right column's name, such as "x86-64". */
  right: string;
  /** The matched groups, top to bottom. */
  groups: readonly MatchedGroup[];
}

export function SideBySide({ label, left, right, groups }: SideBySideProps) {
  if (!left || !right) throw new Error('SideBySide: both columns need a name.');
  if (!groups.length) throw new Error('SideBySide: no groups.');
  for (const [index, group] of groups.entries()) {
    if (!group.left.length && !group.right.length) throw new Error(`SideBySide: group ${index} has no lines on either side.`);
    if (group.mark !== undefined && (!Number.isInteger(group.mark) || group.mark < 0)) throw new Error(`SideBySide: group ${index} has mark ${group.mark}.`);
  }
  const hasNotes = groups.some((group) => group.note);

  return (
    // The figure scrolls sideways by itself, never the page. Rows span every column, so a marked
    // group's background and bar run the full width, scrolled or not.
    <ol
      aria-label={label}
      className={`grid grid-cols-[auto_minmax(max-content,1fr)] scrolls overflow-x-auto ${hasNotes ? 'sm:grid-cols-[max-content_max-content_minmax(10rem,1fr)]' : 'sm:grid-cols-[max-content_minmax(max-content,1fr)]'}`}
    >
      {/* The column heads, on a wide screen only; on a phone each side is named where it starts. */}
      <li aria-hidden="true" className={`col-span-full hidden grid-cols-subgrid border-l-3 border-transparent pr-3 pb-2 pl-3 sm:grid ${QUIET}`}>
        <span className="pr-10">{left}</span>
        <span className={hasNotes ? 'pr-5' : undefined}>{right}</span>
      </li>
      {groups.map((group, index) => (
        <li
          key={index}
          className={`col-span-full grid grid-cols-subgrid content-start border-t border-l-3 border-t-line py-1.5 pr-3 pl-3 ${group.mark === undefined ? 'border-l-transparent' : 'bg-sunken'}`}
          style={group.mark === undefined ? undefined : { borderLeftColor: series(group.mark) }}
        >
          <Side name={left} lines={group.left} wide />
          <Side name={right} lines={group.right} last={!hasNotes} />
          {/* On a phone the note goes under the group; it takes the column's width without widening it. */}
          {group.note && <span className={`col-start-2 w-0 min-w-full pb-1 leading-snug sm:col-start-auto sm:w-auto sm:min-w-0 sm:pb-0 sm:leading-6 ${LABEL}`}>{group.note}</span>}
        </li>
      ))}
    </ol>
  );
}

function Side({ name, lines, last = false, wide = false }: { name: string; lines: readonly string[]; last?: boolean; wide?: boolean }) {
  return (
    <>
      {/* On a phone, which form these lines are in; on a wide screen the column head says it. */}
      {lines.length > 0 && <span className={`pr-5 leading-6 whitespace-nowrap sm:sr-only ${QUIET}`}>{name}</span>}
      {/* Twice the room after the left form, so the two read as two columns and not one long line. */}
      <span className={`${lines.length ? '' : 'hidden sm:block'} ${last ? '' : wide ? 'sm:pr-10' : 'sm:pr-5'}`}>
        {lines.map((line, index) => (
          <span key={index} className={`block min-h-6 whitespace-pre leading-6 ${VALUE}`}>
            {line}
          </span>
        ))}
      </span>
    </>
  );
}
