import type { CSSProperties } from 'react';
import { Breakable } from '@/components/react/Breakable';
import { isCode, QUIET, VALUE } from './parts';

/*
 * The few fixed facts a write-up opens with, in one place: a vulnerability's identifier, versions
 * and dates; a binary's version, architecture and hash; a build's parts, cost and time. A name and
 * a value per row, with hairlines between, like a flow without its numbers. A real <dl>: the post's
 * styles leave description lists alone. No JS.
 */

export interface Fact {
  /** What the fact is, in plain words. */
  name: string;
  /** The fact. Mono when it is code or data (a version, a hash, a date), sans when it is words. */
  value: string;
  /** One quiet line under the value. */
  note?: string;
  /** Makes the value a link. */
  href?: string;
}

interface FactsProps {
  /** What the facts are about, in words, for screen readers. */
  label: string;
  facts: readonly Fact[];
  /** Two columns from a tablet up, filled top to bottom then across; always one on a phone. */
  columns?: 1 | 2;
}

export function Facts({ label, facts, columns = 1 }: FactsProps) {
  // The first fact of the second column, when there are two.
  const half = Math.ceil(facts.length / 2);
  const two = columns === 2 && facts.length > 1;
  return (
    <dl
      aria-label={label}
      // The rows' own padding is taken back at the top and bottom, so the body's padding is the only room around them.
      className={`-my-2.5 grid ${two ? 'sm:grid-flow-col sm:grid-cols-2 sm:grid-rows-(--rows) sm:gap-x-8' : ''}`}
      style={two ? ({ '--rows': `repeat(${half}, auto)` } as CSSProperties) : undefined}
    >
      {facts.map((fact, index) => {
        // A hairline between rows, but none at the top of a column.
        const rule = index === 0 ? '' : two && index === half ? 'border-t border-line sm:border-t-0' : 'border-t border-line';
        return (
          <div key={fact.name} className={`min-w-0 py-2.5 sm:grid sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-baseline sm:gap-4 ${rule}`}>
            <dt className={QUIET}>{fact.name}</dt>
            <dd className="mt-0.5 min-w-0 sm:mt-0">
              <Value fact={fact} />
              {fact.note && <p className={`mt-0.5 ${QUIET}`}>{fact.note}</p>}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

function Value({ fact }: { fact: Fact }) {
  const code = isCode(fact.value);
  // A hash or a path breaks where a reader would split it, and anywhere at all if it still doesn't fit.
  const text = code ? <Breakable text={fact.value} /> : fact.value;
  const look = `wrap-anywhere ${code ? VALUE : 'text-sm text-ink'}`;
  return fact.href ? (
    <a href={fact.href} className={`text-link ${look}`}>
      {text}
    </a>
  ) : (
    <span className={look}>{text}</span>
  );
}
