/**
 * The bit of Markdown comments understand: paragraphs, line breaks, `code`, fenced code blocks,
 * **bold**, *italic*, > quotes, - lists, [links](https://…) and bare links. Built as React elements,
 * never as HTML, so nothing anyone writes can run on the page.
 */

import { Fragment, type ReactNode } from 'react';

type Block = { kind: 'code'; text: string } | { kind: 'quote' | 'list' | 'paragraph'; lines: string[] };

function blocks(source: string): Block[] {
  const result: Block[] = [];
  const lines = source.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trimStart().startsWith('```')) {
      const code: string[] = [];
      while (++i < lines.length && !lines[i].trimStart().startsWith('```')) code.push(lines[i]);
      result.push({ kind: 'code', text: code.join('\n') });
      continue;
    }
    if (!line.trim()) continue;
    const kind = /^\s*>/.test(line) ? 'quote' : /^\s*[-*]\s+/.test(line) ? 'list' : 'paragraph';
    const last = result.at(-1);
    const text = kind === 'quote' ? line.replace(/^\s*>\s?/, '') : kind === 'list' ? line.replace(/^\s*[-*]\s+/, '') : line;
    // A line continues the block above it if it's the same kind and no blank line came between.
    if (last && last.kind === kind && i > 0 && lines[i - 1].trim()) last.lines.push(text);
    else result.push({ kind, lines: [text] });
  }
  return result;
}

const INLINE = /(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(\*[^*\s][^*\n]*\*|_[^_\s][^_\n]*_)|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<]*[^\s<.,:;"')\]!?])/g;

function inline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const [whole, code, bold, italic, label, href, bare] = match;
    const key = match.index;
    if (code) nodes.push(<code key={key}>{code.slice(1, -1)}</code>);
    else if (bold) nodes.push(<strong key={key}>{bold.slice(2, -2)}</strong>);
    else if (italic) nodes.push(<em key={key}>{italic.slice(1, -1)}</em>);
    else if (href) nodes.push(<Link key={key} href={href}>{label}</Link>);
    else if (bare) nodes.push(<Link key={key} href={bare}>{bare.replace(/^https?:\/\//, '')}</Link>);
    else nodes.push(whole);
    last = match.index + whole.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function Link({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="nofollow ugc noopener" className="link">
      {children}
    </a>
  );
}

const withBreaks = (lines: string[]) =>
  lines.map((line, index) => (
    <Fragment key={index}>
      {index > 0 && <br />}
      {inline(line)}
    </Fragment>
  ));

export function Markdown({ source }: { source: string }) {
  return (
    <div className="comment-body">
      {blocks(source).map((block, index) => {
        if (block.kind === 'code') return <pre key={index}><code>{block.text}</code></pre>;
        if (block.kind === 'quote') return <blockquote key={index}>{withBreaks(block.lines)}</blockquote>;
        if (block.kind === 'list') return <ul key={index}>{block.lines.map((line, item) => <li key={item}>{inline(line)}</li>)}</ul>;
        return <p key={index}>{withBreaks(block.lines)}</p>;
      })}
    </div>
  );
}
