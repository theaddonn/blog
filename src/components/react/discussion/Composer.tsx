/**
 * The box for a comment, a reply or an edit: one card, like Medium's. A new comment's card starts
 * as a single line and opens up when you click into it, staying open until it's sent or cancelled
 * (closing on blur would move everything below while you're clicking it). Write or Preview;
 * Ctrl/⌘ Enter sends, Escape cancels, Ctrl/⌘ B, I and K format.
 */

import { useState, type ReactNode } from 'react';
import { ApiError } from './api';
import { Markdown } from './Markdown';

/** Keep in step with worker/comments.ts. */
const MAX_LENGTH = 4000;
const MAX_LINES = 80;

interface Props {
  initial?: string;
  placeholder: string;
  submitLabel: string;
  onSubmit: (body: string) => Promise<void>;
  onCancel?: () => void;
  autoFocus?: boolean;
  /** A row above the text (who you're commenting as). */
  header?: ReactNode;
  /** Starts as one line until clicked into. */
  compact?: boolean;
}

export function Composer({ initial = '', placeholder, submitLabel, onSubmit, onCancel, autoFocus, header, compact }: Props) {
  const [body, setBody] = useState(initial);
  const [opened, setOpened] = useState(false);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const open = !compact || opened || body.length > 0;
  const empty = !body.trim();
  const tooLong = body.split('\n').length > MAX_LINES;

  async function submit() {
    if (empty || busy) return;
    setBusy(true);
    setError('');
    try {
      await onSubmit(body.trim());
      setBody('');
      setOpened(false);
      setPreview(false);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  function cancel() {
    setBody('');
    setError('');
    setOpened(false);
    setPreview(false);
    onCancel?.();
  }

  /** Ctrl/⌘ B, I and K wrap the selection in bold, italic or a link, like most editors. */
  function shortcut(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    const mod = event.metaKey || event.ctrlKey;
    if (mod && event.key === 'Enter') return void submit();
    if (event.key === 'Escape') return cancel();
    const marks = { b: ['**', '**'], i: ['_', '_'], k: ['[', '](https://)'] } as const;
    const mark = mod && marks[event.key.toLowerCase() as keyof typeof marks];
    if (!mark) return;
    event.preventDefault();
    const field = event.currentTarget;
    const { selectionStart: from, selectionEnd: to } = field;
    const next = body.slice(0, from) + mark[0] + body.slice(from, to) + mark[1] + body.slice(to);
    setBody(next);
    requestAnimationFrame(() => field.setSelectionRange(from + mark[0].length, to + mark[0].length));
  }

  return (
    <form
      className="composer"
      data-open={open}
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      {header && <div className="flex items-center gap-2.5 px-4 pt-3.5 text-sm">{header}</div>}
      {preview ? (
        <div className="min-h-[5.5rem] px-4 py-3 text-body">{empty ? <p className="text-mute">Nothing to preview yet.</p> : <Markdown source={body} fold={false} />}</div>
      ) : (
        <textarea
          className="block max-h-[24rem] w-full resize-none overflow-y-auto bg-transparent px-4 py-3 text-base text-ink outline-none placeholder:text-mute [field-sizing:content]"
          style={{ minHeight: open ? '5.5rem' : undefined }}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          onFocus={() => setOpened(true)}
          onKeyDown={shortcut}
          placeholder={placeholder}
          maxLength={MAX_LENGTH}
          rows={1}
          autoFocus={autoFocus}
          aria-label={placeholder}
        />
      )}
      {open && (
        <div className="flex flex-wrap items-center gap-2.5 px-3 pb-3">
          <div className="mr-auto flex items-center gap-3 pl-1 text-xs text-mute">
            <button type="button" className={`tap ${preview ? 'hover:text-ink' : 'text-ink'}`} onClick={() => setPreview(false)} aria-pressed={!preview}>
              Write
            </button>
            <button type="button" className={`tap ${preview ? 'text-ink' : 'hover:text-ink'}`} onClick={() => setPreview(true)} aria-pressed={preview}>
              Preview
            </button>
            <span className="hidden sm:inline" title="**bold**, _italic_, `code`, ```code blocks```, > quotes, - lists, [links](https://…), tables">
              Markdown works
            </span>
            {body.length > MAX_LENGTH * 0.8 && <span className="mono">{MAX_LENGTH - body.length} left</span>}
          </div>
          {(onCancel || compact) && (
            <button type="button" className="btn btn-quiet" onClick={cancel}>
              Cancel
            </button>
          )}
          <button type="submit" className="btn" disabled={empty || busy || tooLong}>
            {submitLabel}
          </button>
        </div>
      )}
      {(error || tooLong) && (
        <p className="border-t border-line px-4 py-2.5 text-sm text-ink" role="alert">
          {error || `That's a lot of lines. Keep it under ${MAX_LINES}.`}
        </p>
      )}
    </form>
  );
}
