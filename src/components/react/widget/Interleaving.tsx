import { DATA, isCode, LABEL, QUIET, series, VALUE } from './parts';

/*
 * The steps of two or three threads (or processes, or a program and an attacker) in the order they
 * really ran: a race, a time-of-check to time-of-use bug, a lost update. A table with a column per
 * thread, one row per step in its thread's column, and, when one shared value is watched, what it
 * holds after each step. The steps where it goes wrong are marked as a listing marks its lines.
 * On a phone three threads become a numbered list. No JS.
 */

export interface InterleavedStep {
  /** Index of the thread that runs it. */
  thread: number;
  /** What it does: a call, a statement, a few words. */
  text: string;
  /** A few quiet words under it. */
  note?: string;
  /** The watched value after this step. */
  value?: string;
  /** A series index: the step, or the pair of steps, where it goes wrong. */
  mark?: number;
}

interface InterleavingProps {
  /** What the figure shows, in words, for screen readers. */
  label: string;
  /** Two or three threads, left to right. */
  threads: readonly string[];
  /** The steps, in the order they ran. */
  steps: readonly InterleavedStep[];
  /** The shared value to follow, such as "balance": a last column with each step's `value`. */
  watch?: string;
}

export function Interleaving({ label, threads, steps, watch }: InterleavingProps) {
  // Better to fail the build than to put a step in a column that isn't there.
  if (threads.length < 2 || threads.length > 3) throw new Error(`Interleaving "${label}": two or three threads, not ${threads.length}.`);
  for (const step of steps) {
    if (!Number.isInteger(step.thread) || step.thread < 0 || step.thread >= threads.length) {
      throw new Error(`Interleaving "${label}": "${step.text}" names a thread that doesn't exist (there are ${threads.length}, counted from 0).`);
    }
  }
  // Three threads don't fit side by side on a phone, so there they become a numbered list.
  const list = threads.length > 2;
  return (
    <>
      <div className={list ? 'hidden sm:block' : undefined}>
        <Steps label={label} threads={threads} steps={steps} watch={watch} />
      </div>
      {list && <List label={label} threads={threads} steps={steps} watch={watch} />}
    </>
  );
}

/** A marked row has a listing's mark: a bar down its left edge and the sunken background. */
const marked = (step: InterleavedStep) => ({
  className: step.mark === undefined ? '' : 'bg-sunken',
  style: { borderLeftColor: step.mark === undefined ? 'transparent' : series(step.mark) },
});

function Steps({ label, threads, steps, watch }: InterleavingProps) {
  // On a phone the gaps narrow and the watched value gets less room (its width includes the row's
  // right padding), so the threads' columns keep about eleven characters of mono each and wrap
  // between words rather than inside them.
  const columns = `auto repeat(${threads.length}, minmax(0, 1fr))${watch ? ' minmax(min-content, var(--watch))' : ''}`;
  return (
    <div role="table" aria-label={label} className="grid gap-x-2.5 [--watch:5.5rem] sm:gap-x-5 sm:[--watch:7rem]" style={{ gridTemplateColumns: columns }}>
      <div role="row" className={`col-span-full grid grid-cols-subgrid border-l-3 border-transparent px-3 pb-2 ${QUIET}`}>
        <span role="columnheader">
          <span className="sr-only">step</span>
        </span>
        {threads.map((thread) => (
          <span key={thread} role="columnheader" className={isCode(thread) ? DATA : undefined}>
            {thread}
          </span>
        ))}
        {watch && (
          <span role="columnheader" className={isCode(watch) ? DATA : undefined}>
            {watch}
          </span>
        )}
      </div>
      {steps.map((step, index) => {
        const mark = marked(step);
        return (
          <div key={index} role="row" className={`col-span-full grid grid-cols-subgrid items-baseline border-t border-l-3 border-line px-3 py-2.5 ${mark.className}`} style={mark.style}>
            <span role="cell" className={DATA}>
              {index + 1}
            </span>
            {threads.map((thread, column) => (
              <span key={thread} role="cell" className="min-w-0 wrap-break-word">
                {column === step.thread && (
                  <>
                    <span className={`block ${said(step.text)}`}>{step.text}</span>
                    {step.note && <span className={`mt-0.5 block ${QUIET}`}>{step.note}</span>}
                  </>
                )}
              </span>
            ))}
            {watch && (
              <span role="cell" className={`wrap-break-word ${VALUE}`}>
                {step.value}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

function List({ label, threads, steps, watch }: InterleavingProps) {
  return (
    // Each step keeps a little room above and below, so a marked one's background isn't tight on its words;
    // between two steps that is Sequence's 12px.
    <ol className="sm:hidden" aria-label={label}>
      {steps.map((step, index) => {
        const mark = marked(step);
        return (
          <li key={index} className={`flex gap-3 border-l-3 px-3 py-1.5 ${mark.className}`} style={mark.style}>
            <span className="w-4 flex-none font-mono text-2xs text-mute tabular-nums leading-4">{index + 1}</span>
            <div className="min-w-0">
              <p className={QUIET}>{threads[step.thread]}</p>
              <p className={`wrap-break-word ${said(step.text)}`}>{step.text}</p>
              {step.note && <p className={QUIET}>{step.note}</p>}
              {watch && step.value !== undefined && (
                <p className={QUIET}>
                  {watch} <span className={VALUE}>{step.value}</span>
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** What a step does: an identifier or a call (open(), balance = 80) in mono, words in sans. */
const said = (text: string) => (isCode(text) ? VALUE : LABEL);
