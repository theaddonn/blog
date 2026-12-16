import type { CSSProperties } from 'react';
import { Arrow, Cell, face, isCode, LABEL, QUIET, series, Swatch, VALUE } from './parts';

/*
 * Messages between two to four parties, in order: a handshake, a request and its reply, a call
 * passing through a hook. Each party is a coloured head with a lifeline under it; each message is
 * an arrow from one lifeline to another, with what is sent above it. Top to bottom. No JS.
 */

export interface SequenceMessage {
  /** Index of the lane that sends. */
  from: number;
  /** Index of the lane that receives; the same as `from` for something a party does by itself. */
  to: number;
  /** What is sent: a packet, a call, a value. */
  text: string;
  /** A few quiet words under the arrow. */
  note?: string;
  /** A reply or a return: the line is dashed. */
  reply?: boolean;
}

interface SequenceProps {
  /** What the exchange is, in words, for screen readers. */
  label: string;
  /** The parties, left to right, each a different name. Their order sets their colours. */
  lanes: readonly string[];
  messages: readonly SequenceMessage[];
}

export function Sequence({ label, lanes, messages }: SequenceProps) {
  for (const message of messages) {
    // Better to fail the build than to draw an arrow to a lane that isn't there.
    if (![message.from, message.to].every((lane) => Number.isInteger(lane) && lane >= 0 && lane < lanes.length)) {
      throw new Error(`Sequence "${label}": "${message.text}" names a lane that doesn't exist (there are ${lanes.length}, counted from 0).`);
    }
  }
  // Four lanes don't fit side by side on a phone, so there they become a numbered list.
  const list = lanes.length > 3;
  return (
    <>
      <div className={list ? 'hidden sm:block' : undefined}>
        <Picture label={label} lanes={lanes} messages={messages} />
      </div>
      {list && <List label={label} lanes={lanes} messages={messages} />}
    </>
  );
}

function Picture({ label, lanes, messages }: { label: string; lanes: readonly string[]; messages: readonly SequenceMessage[] }) {
  const count = lanes.length;
  return (
    <div>
      <div className="grid justify-items-center" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }} aria-hidden="true">
        {lanes.map((lane, index) => (
          <div key={lane} className="max-w-full px-1 text-center">
            <Cell color={series(index)} wide>
              <span className={face(lane)}>{lane}</span>
            </Cell>
          </div>
        ))}
      </div>
      <ol aria-label={label}>
        {messages.map((message, index) => (
          <Message key={index} message={message} lanes={lanes} />
        ))}
      </ol>
    </div>
  );
}

function Message({ message, lanes }: { message: SequenceMessage; lanes: readonly string[] }) {
  const count = lanes.length;
  const centre = (lane: number) => ((lane + 0.5) / count) * 100;
  const spoken = <span className="sr-only">{message.from === message.to ? `${lanes[message.from]}: ` : `${lanes[message.from]} to ${lanes[message.to]}: `}</span>;

  // Something a party does by itself: a square on its lifeline with the words beside it, on the
  // side with room (the left of the last lane).
  if (message.from === message.to) {
    const last = message.from === count - 1 && count > 1;
    const side: CSSProperties = last ? { paddingRight: `calc(${100 - centre(message.from)}% - 5px)` } : { paddingLeft: `calc(${centre(message.from)}% - 5px)` };
    return (
      <li className="group relative">
        <div className="relative pt-3">
          <Lifelines count={count} />
          <div className={`relative flex items-center gap-2 ${last ? 'flex-row-reverse text-right' : ''}`} style={side}>
            <Swatch color={series(message.from)} />
            <p className={`min-w-0 wrap-break-word ${said(message.text)}`}>
              {spoken}
              <span className="bg-paper">{message.text}</span>
            </p>
          </div>
        </div>
        <Under note={message.note} count={count} style={side} beside={last ? 'left' : 'right'} />
      </li>
    );
  }

  const low = Math.min(message.from, message.to);
  const high = Math.max(message.from, message.to);
  const between: CSSProperties = { marginLeft: `${centre(low)}%`, width: `${centre(high) - centre(low)}%` };
  const rightward = message.to > message.from;

  return (
    <li className="group relative">
      <div className="relative pt-3">
        <Lifelines count={count} />
        <p className={`relative px-2 text-center wrap-break-word ${said(message.text)}`} style={between}>
          {spoken}
          {/* Paper behind the words, so a lifeline they sit on doesn't run through them. */}
          <span className="bg-paper">{message.text}</span>
        </p>
        <div className="relative mt-1.5 flex h-px" style={between}>
          <Arrow to={rightward ? 'right' : 'left'} dashed={message.reply} />
        </div>
      </div>
      <Under note={message.note} count={count} style={between} />
    </li>
  );
}

/** The note under a message, and room to the next one. The lifelines stop at the last message. */
function Under({ note, count, style, beside }: { note?: string; count: number; style: CSSProperties; beside?: 'left' | 'right' }) {
  return (
    <div className="relative pt-1.5 pb-3">
      <span className="group-last:hidden">
        <Lifelines count={count} />
      </span>
      {note && (
        <p className={`relative wrap-break-word ${QUIET} ${beside ? '' : 'px-2 text-center'}`} style={style}>
          {/* Beside a square, the note lines up with the words, not the square. The paper is only
              behind the words, so the other lifelines carry on past the line. */}
          {beside ? (
            <span className={beside === 'right' ? 'ml-4.5 block' : 'mr-4.5 block text-right'}>
              <span className="bg-paper">{note}</span>
            </span>
          ) : (
            <span className="bg-paper">{note}</span>
          )}
        </p>
      )}
    </div>
  );
}

function Lifelines({ count }: { count: number }) {
  return Array.from({ length: count }, (_, lane) => (
    <span key={lane} className="absolute inset-y-0 w-px bg-line-strong" style={{ left: `${((lane + 0.5) / count) * 100}%` }} aria-hidden="true" />
  ));
}

function List({ label, lanes, messages }: { label: string; lanes: readonly string[]; messages: readonly SequenceMessage[] }) {
  return (
    <ol className="space-y-3 sm:hidden" aria-label={label}>
      {messages.map((message, index) => (
        <li key={index} className="flex gap-3">
          <span className="w-4 flex-none font-mono text-2xs text-mute tabular-nums leading-4">{index + 1}</span>
          <div className="min-w-0">
            <p className={QUIET}>{message.from === message.to ? lanes[message.from] : `${lanes[message.from]} → ${lanes[message.to]}`}</p>
            <p className={`wrap-break-word ${said(message.text)}`}>{message.text}</p>
            {message.note && <p className={QUIET}>{message.note}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** What is sent, above an arrow: an identifier or a value (send(), SYN-ACK, 142) in mono, words in sans. */
const said = (text: string) => (isCode(text) ? VALUE : LABEL);
