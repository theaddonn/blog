import { DATA, series } from './parts';

/*
 * Things that happened, in order: an investigation, a format's versions, a disclosure, a build's
 * progress. Like `Flow`, but dated and quieter: a hairline with a small square per event, the date
 * to its left (above the title on a phone). No JS.
 */

export interface TimelineEvent {
  /** When: a date, a day, a version. Mono. */
  when: string;
  /** What happened, in a few words. */
  title: string;
  /** A sentence under the title. */
  note?: string;
  /** A series colour index, for the events the figure is about; others get a grey square. */
  mark?: number;
}

export function Timeline({ label, events }: { label: string; events: readonly TimelineEvent[] }) {
  return (
    <ol aria-label={label}>
      {events.map((event, index) => (
        <li key={index} className="group flex gap-4 pb-5 last:pb-0">
          <p className={`hidden w-26 flex-none text-right leading-5 sm:block ${DATA}`}>{event.when}</p>
          <div className="relative w-2.5 flex-none" aria-hidden="true">
            {/* The line from this square's middle down to the next one's, through the 20px between. */}
            <span className="absolute top-2 -bottom-7 left-1.25 w-px bg-line-strong group-last:hidden sm:top-2.5 sm:-bottom-7.5" />
            <span
              className={`absolute top-0.75 left-0 size-2.5 sm:top-1.25 ${event.mark === undefined ? 'bg-line-strong' : ''}`}
              style={event.mark === undefined ? undefined : { background: series(event.mark) }}
            />
          </div>
          <div className="min-w-0">
            <p className={`leading-4 sm:hidden ${DATA}`}>{event.when}</p>
            <p className="mt-0.5 text-sm text-ink sm:mt-0">{event.title}</p>
            {event.note && <p className="mt-0.5 text-sm text-body">{event.note}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
