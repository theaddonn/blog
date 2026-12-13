/**
 * Up, score, down: the same control on a post and on a comment. On a post it sits in an outlined
 * pill; on a comment it's bare, like the rest of a comment's actions.
 */

import { ArrowBigDown, ArrowBigUp } from 'lucide-react';

interface Props {
  score: number | null;
  mine: number;
  onVote?: (value: 1 | -1) => void;
  /** Why voting is off, if it is (signed out, your own comment). */
  disabledReason?: string;
  outlined?: boolean;
  /** A tooltip on the score, such as the split into ups and downs. */
  detail?: string;
  /** Called with the reason when someone taps a vote that's off, since a phone never shows the tooltip. */
  onBlocked?: (reason: string) => void;
}

export function VoteControl({ score, mine, onVote, disabledReason, outlined, detail, onBlocked }: Props) {
  // Off but still tappable (aria-disabled, not disabled), so a tap can say why.
  const disabled = !onVote || !!disabledReason;
  const press = (value: 1 | -1) => (disabled ? disabledReason && onBlocked?.(disabledReason) : onVote?.(value));
  return (
    <div className={`vote-control${outlined ? ' outlined' : ''}`} role="group" aria-label="Votes" data-mine={mine}>
      <button type="button" aria-pressed={mine === 1} aria-disabled={disabled} onClick={() => press(1)} aria-label="Vote up" title={disabledReason}>
        <ArrowBigUp size={18} strokeWidth={1.75} aria-hidden />
      </button>
      <span className="mono" title={detail}>
        {score ?? '·'}
      </span>
      <button type="button" aria-pressed={mine === -1} aria-disabled={disabled} onClick={() => press(-1)} aria-label="Vote down" title={disabledReason}>
        <ArrowBigDown size={18} strokeWidth={1.75} aria-hidden />
      </button>
    </div>
  );
}
