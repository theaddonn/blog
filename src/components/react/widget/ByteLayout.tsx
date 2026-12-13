import type { CSSProperties } from 'react';
import { inkOn, SERIES_COLORS } from './colors';

/*
 * A run of bytes split into fields, drawn the way the bone batcher draws bones: one square per byte,
 * coloured by field, with the field's offset above, a bracket under exactly its bytes, and its name
 * (and type, after a " · ") under that. No JS, so it renders as plain HTML and costs nothing on the page.
 */

export interface ByteField {
  /** Byte offset of the field's first byte. */
  offset?: number;
  name: string;
  /** Known bytes as hex pairs. */
  bytes?: readonly string[];
  /** Bytes whose value isn't fixed: drawn as outlines. */
  unknown?: number;
  /** A long run shown as one bar instead of squares, such as a string or a repeated block. */
  span?: string;
}

export function ByteLayout({ fields, label }: { fields: readonly ByteField[]; label: string }) {
  return (
    <ol className="flex flex-wrap items-start gap-x-5 gap-y-5" aria-label={label}>
      {fields.map((field, index) => (
        <Field key={`${field.offset}-${field.name}`} field={field} color={SERIES_COLORS[index % SERIES_COLORS.length]!} />
      ))}
    </ol>
  );
}

function Field({ field, color }: { field: ByteField; color: string }) {
  const filled = { background: color, color: inkOn(color) };
  const outline = { '--series': color } as CSSProperties;
  const [name, type] = field.name.split(' · ');

  return (
    <li className="min-w-0">
      {/* The bracket is as wide as the bytes, even when the name under it is wider. */}
      <div className="w-fit max-w-full">
        <p className="mb-1.5 h-4 font-mono text-2xs text-mute tabular-nums">{field.offset ?? ''}</p>
        <div className="flex flex-wrap gap-0.75">
          {/* In groups of four that never split, so a long field wraps between words, not inside one. */}
          {inFours([
            ...(field.bytes ?? []).map((byte, index) => (
              <span key={`b${index}`} className={SQUARE} style={filled}>
                {byte}
              </span>
            )),
            ...Array.from({ length: field.unknown ?? 0 }, (_, index) => (
              <span key={`u${index}`} className={`${SQUARE} byte-outline`} style={outline} />
            )),
          ]).map((group, index) => (
            <span key={index} className="flex gap-0.75">
              {group}
            </span>
          ))}
          {field.span && (
            <span className={`${SQUARE_HEIGHT} flex min-w-0 items-center px-2.5 ${face(field.span)} font-medium wrap-anywhere`} style={filled}>
              {field.span}
            </span>
          )}
        </div>
        <span className="mt-1.5 block h-1.5 border-x border-b border-line-strong" aria-hidden="true" />
      </div>
      <p className="mt-1.5 leading-snug">
        {/* The name is a label, so sans; its type or range under it is data, so mono. */}
        <span className="block text-xs text-body">{name}</span>
        {type && <span className="block font-mono text-2xs text-mute">{type}</span>}
      </p>
    </li>
  );
}

// What a bar holds: an identifier or a value (minecraft:voxel_shape, 256 × entry_count) is mono;
// a description in words (UTF-8, zero padded) is sans.
const looksLikeCode = (text: string) => !/\s/.test(text) || /[_:×[\]]/.test(text);
const face = (text: string) => (looksLikeCode(text) ? 'font-mono text-2xs' : 'font-sans text-xs');

const inFours = <T,>(items: T[]) => Array.from({ length: Math.ceil(items.length / 4) }, (_, i) => items.slice(i * 4, i * 4 + 4));

// The same size as a bone in the bone batcher.
const SQUARE_HEIGHT = 'min-h-7 sm:min-h-8';
const SQUARE = `grid size-7 place-items-center font-mono text-2xs font-medium sm:size-8`;
