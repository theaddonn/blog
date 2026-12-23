/**
 * Comments in GitHub-flavoured Markdown: emphasis, ~~strike~~, `code`, fenced code blocks, quotes,
 * lists and task lists, tables, links and bare URLs. Rendered as React elements with raw HTML
 * switched off, so nothing anyone writes can run on the page; `javascript:` and other unsafe links
 * are dropped by react-markdown. Headings come out as bold lines (a comment has no sections) and
 * images as links (no tracking pixels or giant pictures in a thread).
 *
 * Long comments are folded to a few paragraphs' height with "Read more", like YouTube's, so one
 * essay doesn't push the rest of the thread off the screen.
 */

import { useLayoutEffect, useRef, useState, type ComponentProps } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

/** Taller than this (in px) and a comment is folded. */
const FOLD_AT = 320;

const Heading = ({ children }: ComponentProps<'h1'>) => <p className="font-semibold text-ink">{children}</p>;

const components: Components = {
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="nofollow ugc noopener" className="link">
      {children}
    </a>
  ),
  img: ({ src, alt }) =>
    typeof src === 'string' ? (
      <a href={src} target="_blank" rel="nofollow ugc noopener" className="link">
        {alt || 'image'}
      </a>
    ) : null,
  h1: Heading,
  h2: Heading,
  h3: Heading,
  h4: Heading,
  h5: Heading,
  h6: Heading,
  // The box of a task list, which Markdown leaves without a name.
  input: ({ checked }) => <input type="checkbox" checked={checked} disabled aria-label={checked ? 'done' : 'to do'} />,
  table: ({ children }) => (
    <div className="comment-table">
      <table>{children}</table>
    </div>
  ),
};

export function Markdown({ source, fold = true }: { source: string; fold?: boolean }) {
  const body = useRef<HTMLDivElement>(null);
  const [tall, setTall] = useState(false);
  const [open, setOpen] = useState(false);

  useLayoutEffect(() => {
    const element = body.current;
    if (!element) return;
    const measure = () => {
      if (fold) setTall(element.scrollHeight > FOLD_AT + 80);
      // Code and tables cut off by the column get a line on their right edge, like in posts.
      element.querySelectorAll<HTMLElement>('pre, .comment-table').forEach((block) => {
        block.toggleAttribute('data-overflows', block.scrollWidth > block.clientWidth + 1);
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [fold, source]);

  const folded = tall && !open;
  return (
    <>
      <div ref={body} className="comment-body" data-folded={folded || undefined} style={folded ? { maxHeight: FOLD_AT } : undefined}>
        <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml components={components}>
          {source}
        </ReactMarkdown>
      </div>
      {tall && (
        // While folded it sits up in the faded part, not under an empty band. A button, not a link, so ink, not the accent.
        <button type="button" className={`tap relative block w-fit text-sm text-ink underline decoration-line-strong decoration-(--underline-thickness) underline-offset-(--underline-offset) transition-colors hover:decoration-ink ${folded ? '-mt-8' : 'mt-1'}`} onClick={() => {
            setOpen(!open);
            // Folding it again from far down a long comment would leave its top above the window.
            if (open) requestAnimationFrame(() => body.current?.scrollIntoView({ block: 'nearest' }));
          }}
          aria-expanded={open}
        >
          {open ? 'show less' : 'read more'}
        </button>
      )}
    </>
  );
}
