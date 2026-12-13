import type { CSSProperties } from 'react';
import { inkOn, SERIES_COLORS } from './colors';

/*
 * A run of bytes split into fields, drawn the way the bone batcher draws bones: one square per byte,
 * coloured by field, with the field's offset above and its name underneath. No JS, so it renders as
 * plain HTML and costs nothing on the page.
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
    <ol className="flex flex-wrap items-start gap-x-4 gap-y-5" aria-label={label}>
      {fields.map((field, index) => (
        <Field key={`${field.offset}-${field.name}`} field={field} color={SERIES_COLORS[index % SERIES_COLORS.length]!} />
      ))}
    </ol>
  );
}

function Field({ field, color }: { field: ByteField; color: string }) {
  const filled = { background: color, color: inkOn(color) };
  const outline = { '--series': color } as CSSProperties;

  return (
    <li className="min-w-0">
      <p className="mb-1.5 h-4 font-mono text-2xs text-mute tabular-nums">{field.offset ?? ''}</p>
      <div className="flex flex-wrap gap-0.75">
        {field.bytes?.map((byte, index) => (
          <span key={index} className={SQUARE} style={filled}>
            {byte}
          </span>
        ))}
        {Array.from({ length: field.unknown ?? 0 }, (_, index) => (
          <span key={index} className={`${SQUARE} byte-outline`} style={outline} />
        ))}
        {field.span && (
          <span className={`${SQUARE_HEIGHT} flex min-w-0 items-center px-2.5 font-mono text-2xs font-medium wrap-anywhere`} style={filled}>
            {field.span}
          </span>
        )}
      </div>
      <div className="mt-2 flex items-center gap-2 text-body">
        <span className="h-px min-w-2 grow bg-line-strong" />
        <span className="font-mono text-2xs">{field.name}</span>
        <span className="h-px min-w-2 grow bg-line-strong" />
      </div>
    </li>
  );
}

// The same size as a bone in the bone batcher.
const SQUARE_HEIGHT = 'min-h-7 sm:min-h-8';
const SQUARE = `grid size-7 place-items-center font-mono text-2xs font-medium sm:size-8`;
