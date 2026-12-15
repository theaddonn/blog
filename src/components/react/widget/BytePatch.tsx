import { Cell, DATA, inGroups, QUIET, series } from './parts';

/*
 * The bytes at one place before and after a patch or a hook. Bytes that stay the same are empty
 * boxes; the ones that change are outlines before and solid after, with a bracket under the new
 * run and what it is (jmp hook) under that. No JS.
 */

interface BytePatchProps {
  /** What was patched, in words, for screen readers. */
  label: string;
  /** Where the first byte is, written above it. */
  offset?: string;
  /** The bytes before, as hex pairs. */
  before: readonly string[];
  /** The bytes after, as hex pairs, as many as before. */
  after: readonly string[];
  /** What the new bytes are, in mono, such as "jmp hook". */
  note?: string;
}

// Each byte's slot in the bracket: a cell wide, then the 3px gap to the next one.
const SLOT = 'w-7 sm:w-8';
const COLOR = series(0);

export function BytePatch({ label, offset, before, after, note }: BytePatchProps) {
  const changed = before.map((byte, index) => byte.toLowerCase() !== after[index]?.toLowerCase());
  const noteAt = changed.indexOf(true);
  const indices = before.map((_, index) => index);

  return (
    <div className="flex gap-3" role="img" aria-label={label}>
      {/* On a phone this column would cost a four of bytes, so there the labels go above their rows. */}
      <div className={`hidden w-14 flex-none flex-col gap-0.75 sm:flex ${QUIET}`} aria-hidden="true">
        <span className="mb-0.75 h-4" />
        <span className="flex h-7 items-center sm:h-8">before</span>
        <span className="flex h-7 items-center sm:h-8">after</span>
      </div>
      {/* In fours, each four holding both rows, so before and after always wrap at the same places. */}
      <div className="flex min-w-0 flex-wrap" aria-hidden="true">
        {inGroups(indices).map((four) => (
          <div key={four[0]} className="flex flex-col gap-0.75">
            <p className={`mb-0.75 h-4 ${DATA}`}>{four[0] === 0 ? offset : ''}</p>
            <RowLabel first={four[0] === 0}>before</RowLabel>
            <Row bytes={before} indices={four} changed={changed} look="outline" />
            <RowLabel first={four[0] === 0} apart>
              after
            </RowLabel>
            <Row bytes={after} indices={four} changed={changed} look="filled" />
            {/* The bracket under the changed run, drawn a slot at a time so it can cross from one four to the next. */}
            <span className="mt-0.75 flex h-1.5">
              {four.map((index) => (
                <span key={index} className="flex">
                  <span
                    className={`${SLOT} ${changed[index] ? 'border-b border-line-strong' : ''} ${changed[index] && !changed[index - 1] ? 'border-l' : ''} ${changed[index] && !changed[index + 1] ? 'border-r' : ''}`}
                  />
                  <span className={`w-0.75 ${changed[index] && changed[index + 1] ? 'border-b border-line-strong' : ''}`} />
                </span>
              ))}
            </span>
            {/* Only the four where the run starts has a line for the note, so wrapped lines don't leave a blank one. */}
            {note && four.includes(noteAt) && (
              <span className="mt-0.75 flex h-4">
                {four.map((index) => (
                  <span key={index} className={`${SLOT} relative mr-0.75 flex-none`}>
                    {index === noteAt && <span className={`absolute top-0 left-0 whitespace-nowrap ${DATA}`}>{note}</span>}
                  </span>
                ))}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/** A row's name above it, on a phone only. Written over the first four; the others keep the line empty so the rows stay level. */
function RowLabel({ first, apart = false, children }: { first: boolean; apart?: boolean; children: string }) {
  // The second label stands off the row above it, so it reads as belonging to the row below.
  return <span className={`flex h-4 items-end sm:hidden ${apart ? 'mt-1.5' : ''} ${QUIET}`}>{first ? children : ''}</span>;
}

function Row({ bytes, indices, changed, look }: { bytes: readonly string[]; indices: number[]; changed: boolean[]; look: 'outline' | 'filled' }) {
  return (
    <span className="flex gap-0.75 pr-0.75">
      {indices.map((index) => (
        <Cell key={index} color={COLOR} look={changed[index] ? look : 'empty'}>
          {bytes[index]}
        </Cell>
      ))}
    </span>
  );
}
