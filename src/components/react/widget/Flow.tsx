import { Breakable } from '@/components/react/Breakable';
import { Cell, QUIET, series, VALUE } from './parts';

/*
 * A few steps in order: numbered squares in the series colours joined by a line, with where it
 * happens and what it happens to beside each. Top to bottom on every screen, since the names are
 * file paths and type names that don't fit side by side. No JS.
 */

export interface FlowStep {
  /** Where it happens, in plain words. */
  label: string;
  /** The files, types or names at that step, one per line. Mono. */
  names?: readonly string[];
  /** What happens there, in a few plain words. */
  note?: string;
}

export function Flow({ steps, label }: { steps: readonly FlowStep[]; label: string }) {
  return (
    <ol aria-label={label}>
      {steps.map((step, index) => (
        <Step key={step.label} step={step} number={index + 1} />
      ))}
    </ol>
  );
}

function Step({ step, number }: { step: FlowStep; number: number }) {
  return (
    <li className="group relative flex gap-4 pb-5 last:pb-0">
      {/* The line down to the next step. */}
      <span className="absolute top-8 bottom-1 left-3.5 w-px bg-line-strong group-last:hidden sm:top-9 sm:left-4" aria-hidden="true" />
      <Cell color={series(number - 1)}>{number}</Cell>
      <div className="min-w-0 pt-1 sm:grid sm:grow sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-4 sm:pt-1.5">
        <p className={QUIET}>{step.label}</p>
        <div className="mt-0.5 space-y-1 sm:mt-0">
          {step.names?.map((name) => (
            <p key={name} className={`${VALUE} wrap-break-word`}>
              <Breakable text={name} />
            </p>
          ))}
          {step.note && <p className="text-sm text-body">{step.note}</p>}
        </div>
      </div>
    </li>
  );
}

