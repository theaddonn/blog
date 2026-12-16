import type { CSSProperties, ReactNode } from 'react';
import { inkOn, SERIES_COLORS } from './colors';

/*
 * The small parts every diagram in the kit is drawn with, so they all share one hand: the square
 * cell, the bracket under a run of cells, the legend, and the few text styles for what is written
 * on a figure. A new diagram is put together from these; it doesn't bring its own sizes or greys.
 */

/** The series colour for the nth thing in a figure (fields, steps, lanes), going round. */
export const series = (index: number) => SERIES_COLORS[((index % SERIES_COLORS.length) + SERIES_COLORS.length) % SERIES_COLORS.length]!;

// What is written on a figure. Mono is for data only (offsets, bytes, values, types, identifiers).
/** A name or a label, in words. */
export const LABEL = 'text-xs text-body';
/** A name that is the subject: a device, a picture, a row's own name. */
export const NAME = 'text-xs text-ink';
/** A quiet label: where or when something is, a column head. */
export const QUIET = 'text-xs text-mute';
/** Data next to a diagram: an offset, an address, a count, a type. */
export const DATA = 'font-mono text-2xs text-mute tabular-nums';
/** Data that is the subject: an identifier, a value. */
export const VALUE = 'font-mono text-2xs text-ink';

/**
 * Whether a piece of text is an identifier or a value rather than words: it has the marks of code
 * (`_ : / ( ) [ ] × = < >`, or a dot inside a word), is camelCase, is all capitals (SYN-ACK),
 * starts with a digit, or is a run of hex. "magic", "heap" and "client" are words; "entry_count",
 * "ws2_32.dll", "0x40" and "e3b0c442" are code. A sentence's full stop doesn't make it code.
 */
export const isCode = (text: string) =>
  /[_:/()[\]×=<>]/.test(text) || /\S\.\S/.test(text) || /[a-z][A-Z]/.test(text) || /^[A-Z0-9-]{2,}$/.test(text) || /^\d/.test(text) || /^[0-9a-f]{8,}$/.test(text);
/** The typeface for text that may be either: mono for code, sans for words. */
export const face = (text: string) => (isCode(text) ? 'font-mono text-2xs' : 'font-sans text-xs');

/** Splits a run into groups (of four, unless said otherwise) that stay together when a row wraps. */
export const inGroups = <T,>(items: readonly T[], size = 4): T[][] => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, i * size + size));

/** A cell's side: 28px, 32px from a tablet up. Everything drawn in cells is a multiple of this. */
export const CELL_SIZE = 'size-7 sm:size-8';
export const CELL_HEIGHT = 'min-h-7 sm:min-h-8';
/** The gap between two cells. */
export const CELL_GAP = 'gap-0.75';

type Look = 'filled' | 'outline' | 'open' | 'empty';

// The edge of each look that isn't filled. An outline without a colour is the neutral one:
// something set apart, not one of the series.
const edgeOf = (look: Look, color?: string) =>
  look === 'outline'
    ? color
      ? 'byte-outline'
      : 'shadow-[inset_0_0_0_2px_var(--line-strong)]'
    : look === 'open'
      ? 'border border-line-strong text-ink'
      : look === 'empty'
        ? 'border border-line-strong text-mute'
        : '';
const fillOf = (look: Look, color?: string) =>
  look === 'filled' && color ? { background: color, color: inkOn(color) } : look === 'outline' && color ? ({ '--series': color } as CSSProperties) : undefined;

/**
 * One square: a byte, a bit, a bone, a step's number. Four looks: `filled` is solid colour with
 * its text on it, the thing the figure is about; `outline` is a value that isn't fixed; `open` is
 * a hairline box around something real that the figure isn't about; `empty` is a place with
 * nothing in it, or nothing new (the same box, its text grey).
 */
export function Cell({ color, look = 'filled', wide = false, title, children }: { color?: string; look?: Look; wide?: boolean; title?: string; children?: ReactNode }) {
  const size = wide ? `${CELL_HEIGHT} flex items-center px-2.5` : `grid ${CELL_SIZE} place-items-center`;
  return (
    <span className={`${size} flex-none font-mono text-2xs font-medium ${edgeOf(look, color)}`} style={fillOf(look, color)} title={title}>
      {children}
    </span>
  );
}

// Two or three cells and the gaps between them, so a tall bar lines up with short ones stacked beside it.
const BAR_ROWS = { 1: 'min-h-7 sm:min-h-8', 2: 'min-h-14.75 sm:min-h-16.75', 3: 'min-h-22.5 sm:min-h-25.5' } as const;

/**
 * A bar: a region, a layer, a share of a whole. As wide as it is given room, as tall as `rows`
 * cells, with its name at the left and, if there is one, a figure at the right. The looks are the
 * cell's: solid colour, an outline, a hairline box (`open`), or the same box with grey text (`empty`).
 * `mono` is for names that are always identifiers (a struct's members), so `fd` isn't taken for a word.
 */
export function Bar({ color, look = 'filled', rows = 1, name, data, mono = false }: { color?: string; look?: Look; rows?: 1 | 2 | 3; name: string; data?: string; mono?: boolean }) {
  return (
    <span className={`flex min-w-0 items-center justify-between gap-3 px-2.5 font-medium ${BAR_ROWS[rows]} ${edgeOf(look, color)}`} style={fillOf(look, color)}>
      <span className={`min-w-0 wrap-anywhere ${mono ? 'font-mono text-2xs' : face(name)}`}>{name}</span>
      {data && <span className="flex-none font-mono text-2xs tabular-nums">{data}</span>}
    </span>
  );
}

/** A row of cells that stay together. */
export function Cells({ children, wrap = false }: { children: ReactNode; wrap?: boolean }) {
  return <span className={`flex ${CELL_GAP} ${wrap ? 'flex-wrap' : ''}`}>{children}</span>;
}

/** The bracket under a run of cells: exactly as wide as what it is under. */
export function Bracket() {
  return <span className="mt-1.5 block h-1.5 border-x border-b border-line-strong" aria-hidden="true" />;
}

/**
 * The house arrow: a 1px line in ink with a small solid head. It is as wide as the room it is
 * given (a width on its parent, or a flex row it grows in) and never shorter than 24px.
 * `to` points it left or gives it a head at both ends; `dashed` is a reply or a return.
 */
export function Arrow({ to = 'right', dashed = false }: { to?: 'right' | 'left' | 'both'; dashed?: boolean }) {
  return (
    <span className="relative block h-px min-w-6 grow" aria-hidden="true">
      <span className={`absolute inset-x-0 top-0 ${dashed ? 'border-t border-dashed border-ink' : 'h-px bg-ink'}`} />
      {to !== 'left' && <span className="absolute -top-1 -right-px h-2.25 w-1.25 bg-ink [clip-path:polygon(0_0,100%_50%,0_100%)]" />}
      {to !== 'right' && <span className="absolute -top-1 left-0 h-2.25 w-1.25 bg-ink [clip-path:polygon(100%_0,0_50%,100%_100%)]" />}
    </span>
  );
}

/**
 * The small square that stands for a colour: in a legend, beside a name in a diagram. The looks are
 * the cell's; without a colour a filled one is the neutral grey.
 */
export function Swatch({ color, look = 'filled' }: { color?: string; look?: Look }) {
  const edge = look === 'filled' ? (color ? '' : 'bg-line-strong') : look === 'outline' ? (color ? 'byte-outline' : 'shadow-[inset_0_0_0_2px_var(--line-strong)]') : 'border border-line-strong';
  return (
    <span
      className={`size-2.5 flex-none ${edge}`}
      style={look === 'filled' && color ? { background: color } : look === 'outline' && color ? ({ '--series': color } as CSSProperties) : undefined}
      aria-hidden="true"
    />
  );
}

/** What the colours in a figure stand for. Above the diagram, never beside it. */
export function Legend({ children }: { children: ReactNode }) {
  return <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-body">{children}</div>;
}

/** One entry of a legend. `color` is a series colour; without one the key is the neutral grey. `mono` for identifiers. */
export function LegendKey({ color, look = 'filled', mono = false, children }: { color?: string; look?: Look; mono?: boolean; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Swatch color={color} look={look} />
      <span className={mono ? 'font-mono text-2xs' : undefined}>{children}</span>
    </span>
  );
}
