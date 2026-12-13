import { Fragment } from 'react';
import { highlight } from '@/lib/search';

/** The text with every match of the search terms marked. */
export function Highlight({ text, terms }: { text: string; terms: string[] }) {
  return highlight(text, terms).map((segment, i) =>
    segment.marked ? <mark key={i}>{segment.text}</mark> : <Fragment key={i}>{segment.text}</Fragment>,
  );
}
