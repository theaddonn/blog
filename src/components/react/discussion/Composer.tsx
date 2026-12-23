/**
 * The box for a comment, a reply or an edit: one card, like Medium's. A new comment's card starts
 * as a single line (your picture, then the words) and opens up when you click into it, staying open until it's sent or cancelled
 * (closing on blur would move everything below while you're clicking it). Write or Preview;
 * Ctrl/⌘ Enter sends, Ctrl/⌘ B, I and K format. Escape closes an empty box and never throws text
 * away; what is typed is kept as a draft (`draftKey`) until it is sent.
 */

import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { ApiError, drafts } from './api';
import { Boundary } from './Boundary';

// Only for the preview.
const Markdown = lazy(() => import('./Markdown').then((module) => ({ default: module.Markdown })));

/** Keep in step with worker/comments.ts. */
const MAX_LENGTH = 4000;
const MAX_LINES = 80;

interface Props {
  /** The text to start from, for an edit. */
  initial?: string;
  /** Where a draft of this box is kept (src/components/react/discussion/api.ts). Not for edits. */
  draftKey?: string;
  placeholder: string;
  submitLabel: string;
  onSubmit: (body: string) => Promise<void>;
  onCancel?: () => void;
  autoFocus?: boolean;
  /** Who you're commenting as: their picture, in the box before the text. */
  avatar?: ReactNode;
  /** More for the foot of the open box, after write and preview (sign out). */
  foot?: ReactNode;
  /** Starts as one line until clicked into. */
  compact?: boolean;
}

export function Composer({ initial, draftKey, placeholder, submitLabel, onSubmit, onCancel, autoFocus, avatar, foot, compact }: Props) {
  const [body, setBody] = useState(() => initial ?? (draftKey ? drafts.get(draftKey) : ''));
  const [opened, setOpened] = useState(false);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const field = useRef<HTMLTextAreaElement>(null);
  const open = !compact || opened || body.length > 0;
  const empty = !body.trim();
  const tooLong = body.split('\n').length > MAX_LINES;

  // Opened with text in it (an edit, a draft): the caret goes to its end.
  useEffect(() => {
    if (autoFocus) field.current?.setSelectionRange(body.length, body.length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function change(text: string) {
    setBody(text);
    setError('');
    if (draftKey) drafts.set(draftKey, text);
  }

  async function submit() {
    if (empty || busy) return;
    setBusy(true);
    setError('');
    try {
      await onSubmit(body.trim());
      change('');
      setOpened(false);
      setPreview(false);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  /** A new comment's box empties; a reply's just closes, and its draft is there when it is opened again. */
  function cancel() {
    if (compact) change('');
    setError('');
    setOpened(false);
    setPreview(false);
    // Left focused, the box wouldn't open on the next click: it opens on focus.
    field.current?.blur();
    onCancel?.();
  }

  /** Ctrl/⌘ B, I and K wrap the selection in bold, italic or a link, like most editors. */
  function shortcut(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    // Escape closes a box with nothing new in it. Text is never thrown away by a key.
    if (event.key === 'Escape') return void ((empty || body === initial) && cancel());
    const marks = { b: ['**', '**'], i: ['_', '_'], k: ['[', '](https://)'] } as const;
    const mark = (event.metaKey || event.ctrlKey) && marks[event.key.toLowerCase() as keyof typeof marks];
    if (!mark) return;
    event.preventDefault();
    const { selectionStart: from, selectionEnd: to } = event.currentTarget;
    const target = event.currentTarget;
    change(body.slice(0, from) + mark[0] + body.slice(from, to) + mark[1] + body.slice(to));
    requestAnimationFrame(() => target.setSelectionRange(from + mark[0].length, to + mark[0].length));
  }

  return (
    <form
      className="composer"
      data-open={open}
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      // From the text or from the preview.
      onKeyDown={(event) => (event.metaKey || event.ctrlKey) && event.key === 'Enter' && void submit()}
    >
      <div className="flex items-start">
        {/* Level with the first line of the text. */}
        {avatar && <span className="flex-none pt-3 pl-3.5">{avatar}</span>}
        <div className="min-w-0 flex-1">
          {preview && (
            <div className={`min-h-[5.5rem] py-3 pr-4 text-body ${avatar ? 'pl-2.5' : 'pl-4'}`}>
              {empty ? (
                <p className="text-mute">Nothing to preview yet.</p>
              ) : (
                <Boundary instead={<p className="text-mute">The preview didn't load. Your text is safe; reload the page to try again.</p>}>
                  <Suspense fallback={<p className="text-mute">Loading…</p>}>
                    <Markdown source={body} fold={false} />
                  </Suspense>
                </Boundary>
              )}
            </div>
          )}
          {/* Kept while the preview shows, so the caret and undo are still there on the way back. */}
          <textarea
            ref={field}
            className={`${preview ? 'hidden' : 'block'} ${avatar ? 'pl-2.5' : 'pl-4'} max-h-[24rem] w-full resize-none overflow-y-auto bg-transparent py-3 pr-4 text-base text-ink outline-none placeholder:text-mute [field-sizing:content]`}
            style={{ minHeight: open ? '5.5rem' : undefined }}
            value={body}
            onChange={(event) => change(event.target.value)}
            onFocus={() => setOpened(true)}
            onClick={() => setOpened(true)}
            onKeyDown={shortcut}
            placeholder={placeholder}
            maxLength={MAX_LENGTH}
            rows={1}
            autoFocus={autoFocus}
            aria-label={placeholder}
          />
        </div>
      </div>
      {open && (
        <div className="flex flex-wrap items-center gap-2.5 px-3 pb-3">
          <div className="mr-auto flex items-center gap-3 pl-1 text-xs text-mute">
            <button type="button" className="sort-btn" onClick={() => setPreview(false)} aria-pressed={!preview}>
              write
            </button>
            <button type="button" className="sort-btn" onClick={() => setPreview(true)} aria-pressed={preview}>
              preview
            </button>
            <span className="hidden sm:inline" title="**bold**, _italic_, `code`, ```code blocks```, > quotes, - lists, [links](https://…), tables">
              markdown works
            </span>
            {body.length > MAX_LENGTH * 0.8 && <span className="mono">{MAX_LENGTH - body.length} left</span>}
            {foot}
          </div>
          {/* Together, so in a narrow box they move to the next line as a pair. */}
          <div className="ml-auto flex items-center gap-2.5">
            {(onCancel || compact) && (
              <button type="button" className="btn btn-quiet" onClick={cancel}>
                cancel
              </button>
            )}
            <button type="submit" className="btn" disabled={empty || busy || tooLong}>
              {submitLabel}
            </button>
          </div>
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
