/** The box for writing a comment, a reply or an edit. Ctrl/⌘ Enter sends it. */

import { useState } from 'react';
import { ApiError } from './api';

const MAX_LENGTH = 5000;

interface Props {
  initial?: string;
  placeholder?: string;
  submitLabel: string;
  onSubmit: (body: string) => Promise<void>;
  onCancel?: () => void;
  autoFocus?: boolean;
  /** Shown on the left under the box (who you're commenting as). */
  footer?: React.ReactNode;
}

export function Composer({ initial = '', placeholder, submitLabel, onSubmit, onCancel, autoFocus, footer }: Props) {
  const [body, setBody] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const empty = !body.trim();

  async function submit() {
    if (empty || busy) return;
    setBusy(true);
    setError('');
    try {
      await onSubmit(body.trim());
      setBody('');
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <textarea
        className="field block min-h-24 w-full resize-y [field-sizing:content]"
        value={body}
        onChange={(event) => setBody(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) void submit();
          if (event.key === 'Escape' && onCancel) onCancel();
        }}
        placeholder={placeholder}
        maxLength={MAX_LENGTH}
        rows={3}
        autoFocus={autoFocus}
        aria-label={placeholder ?? submitLabel}
      />
      {error && (
        <p className="mt-2 text-sm text-ink" role="alert">
          {error}
        </p>
      )}
      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="mr-auto flex min-w-0 items-center gap-2 text-xs text-mute">{footer}</div>
        {body.length > MAX_LENGTH * 0.8 && <span className="mono text-mute">{MAX_LENGTH - body.length}</span>}
        <span className="mono hidden text-mute sm:inline">markdown works</span>
        {onCancel && (
          <button type="button" className="btn btn-quiet" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn" disabled={empty || busy}>
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
