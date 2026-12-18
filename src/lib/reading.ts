/**
 * How long a post takes to read, worked out from the post as it is built and not from its source:
 * there, one tag can put a whole figure on the page, and a table's bars and a component's
 * attributes look like words.
 *
 * What counts is what gets read through: the running text, the captions and the code. Tables and
 * figures are left out. They are looked things up in and looked at, and in the site's own
 * statistics the time readers gave them didn't follow their words, while a token of code got about
 * the time of a word.
 *
 * The rate is 200 words a minute. Adults read English non-fiction at about 238 (Brysbaert 2019,
 * "How many words do we read per minute?"), which is 224 for words as long as the ones here; about
 * half the readers here read English as a second language, some 17% slower, and a third read on a
 * phone, where hard text is about 10% slower.
 */

import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { render } from 'astro:content';
import { getContainerRenderer as mdxRenderer } from '@astrojs/mdx/container-renderer';
import { getContainerRenderer as reactRenderer } from '@astrojs/react/container-renderer';
import type { Entry } from '@/lib/site';

const WORDS_PER_MINUTE = 200;

export interface Reading {
  /** The words that get read: the running text and the code. */
  words: number;
  seconds: number;
  /** In whole minutes, as it is written on the post. */
  minutes: number;
}

/** Not read through (a table, a figure, a drawing), or not shown. Text hidden by a class or an attribute isn't told apart. */
const LEFT_OUT = new Set(['table', 'figure', 'svg', 'template', 'noscript']);
/** These sit inside a word or a line of code without breaking it; every other tag ends a word. */
const INLINE = new Set(['a', 'abbr', 'b', 'bdi', 'bdo', 'cite', 'code', 'data', 'del', 'dfn', 'em', 'i', 'ins', 'kbd', 'mark', 'q', 's', 'samp', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'u', 'var', 'wbr']);
/** A comment or a doctype, or a tag: its name and its attributes, whose values may hold a `>`. */
const TAG = /<!--[\s\S]*?-->|<![^>]*>|<(\/?)([a-z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/gi;
const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/** The words of a post's HTML that get read: what is separated by spaces and has a letter or a digit in it. */
export function wordsRead(html: string): number {
  const tags = new RegExp(TAG);
  let text = '';
  let leftOut = 0;
  // Inside a figure's caption, which is read like the text around the figure: what `leftOut` was outside it.
  let aroundCaption: number | undefined;
  let from = 0;
  for (let tag = tags.exec(html); tag; tag = tags.exec(html)) {
    if (!leftOut) text += html.slice(from, tag.index);
    from = tags.lastIndex;
    const name = tag[2]?.toLowerCase();
    if (!name) continue;
    const closing = tag[1] === '/';
    if (!closing && (name === 'script' || name === 'style')) {
      // What is inside isn't markup: on to where it ends.
      const end = new RegExp(`</${name}\\s*>`, 'gi');
      end.lastIndex = from;
      from = tags.lastIndex = end.exec(html) ? end.lastIndex : html.length;
    } else if (name === 'figcaption') {
      if (!closing && aroundCaption === undefined) [aroundCaption, leftOut] = [leftOut, 0];
      else if (closing && aroundCaption !== undefined) [leftOut, aroundCaption] = [aroundCaption, undefined];
    } else if (LEFT_OUT.has(name) && !(name === 'svg' && tag[3]?.endsWith('/'))) {
      leftOut = Math.max(0, leftOut + (closing ? -1 : 1));
    }
    if (!leftOut && !INLINE.has(name)) text += ' ';
  }
  if (!leftOut) text += html.slice(from);
  const plain = text.replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));/gi, (whole: string, hex?: string, decimal?: string, named?: string) => {
    // A named character that isn't one of these few is a dash or an accent: part of a word, or no word.
    if (named) return NAMED[named.toLowerCase()] ?? '';
    const code = hex ? Number.parseInt(hex, 16) : Number(decimal);
    return code <= 0x10ffff ? String.fromCodePoint(code) : whole;
  });
  return plain.split(/\s+/).filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
}

let container: Promise<AstroContainer> | undefined;
const known = new Map<string, { body: string | undefined; reading: Promise<Reading> }>();

/** How long this post takes to read. Measured once for each version of a post: every page that lists it asks. */
export function readingOf(entry: Entry): Promise<Reading> {
  const had = known.get(entry.id);
  if (had && had.body === entry.body) return had.reading;
  const reading = measure(entry);
  known.set(entry.id, { body: entry.body, reading });
  return reading;
}

async function measure(entry: Entry): Promise<Reading> {
  let html: string;
  try {
    container ??= loadRenderers([mdxRenderer(), reactRenderer()])
      .then((renderers) => AstroContainer.create({ renderers }))
      .catch((error: unknown) => {
        container = undefined;
        throw error;
      });
    // Without the post page's own `table` and `code` (src/pages/writing/[...slug].astro): they wrap and break lines, and change no words.
    const { Content } = await render(entry);
    html = await (await container).renderToString(Content);
  } catch (error) {
    // A post that is still being written may not render yet. The pages that list it still should,
    // so in dev it is measured roughly from its source, and again the next time it is asked for.
    known.delete(entry.id);
    if (!import.meta.env.DEV) throw error;
    html = entry.body ?? '';
  }
  const words = wordsRead(html);
  const seconds = Math.round((words / WORDS_PER_MINUTE) * 60);
  return { words, seconds, minutes: Math.max(1, Math.round(seconds / 60)) };
}
