import { Cell, QUIET, series, VALUE } from './parts';

/*
 * A stack machine, step by step: what is on the stack after each instruction. One column per
 * step, the stack piled up with its top uppermost over a base line, the instruction under it.
 * What the step pushed or changed is solid; what was already there is an empty box. No JS.
 */

export interface TraceStep {
  /** The instruction, such as "push 3" or "mul". */
  op: string;
  /** The stack after it, from the bottom to the top. */
  stack: readonly string[];
  /** A few quiet words under the instruction. */
  note?: string;
}

const COLOR = series(0);

export function Trace({ label, steps }: { label: string; steps: readonly TraceStep[] }) {
  // Every column keeps a line for a note if any step has one, so the columns of a row, set on
  // their bottoms, line up on their base lines.
  const notes = steps.some((step) => step.note);

  return (
    <ol className="flex flex-wrap items-end gap-x-5 gap-y-6" aria-label={label}>
      {steps.map((step, index) => {
        const before = steps[index - 1]?.stack ?? [];
        // A value longer than a cell holds makes the whole column wide, so its cells stay one width.
        const wide = step.stack.some((value) => value.length > 3);
        return (
          <li key={index} className="flex flex-col items-start">
            <span className="sr-only">{`${step.op}: stack ${step.stack.length ? step.stack.join(', ') : 'empty'}. ${step.note ?? ''}`}</span>
            <div className="flex min-w-7 flex-col gap-0.75 sm:min-w-8" aria-hidden="true">
              {/* The top of the stack is uppermost. */}
              {step.stack
                .map((value, at) => ({ value, at }))
                .reverse()
                .map(({ value, at }) => (
                  <Cell key={at} color={COLOR} look={before[at] === value ? 'empty' : 'filled'} wide={wide}>
                    {value}
                  </Cell>
                ))}
              <span className="h-px bg-line-strong" />
            </div>
            <p className={`mt-1.5 whitespace-nowrap ${VALUE}`} aria-hidden="true">
              {step.op}
            </p>
            {notes && (
              <p className={`h-4 whitespace-nowrap leading-4 ${QUIET}`} aria-hidden="true">
                {step.note}
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
