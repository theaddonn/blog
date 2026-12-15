import { inkOn } from './colors';
import { Bracket, Cell, CELL_HEIGHT, Cells, DATA, face, inGroups, LABEL, series } from './parts';

/*
 * A run of bytes split into fields, drawn the way the bone batcher draws bones: one square per byte,
 * coloured by field, with the field's offset above, a bracket under exactly its bytes, and its name
 * (and type, after a " · ") under that. No JS, so it renders as plain HTML and costs nothing on the page.
 */

export interface ByteField {
  /** Byte offset of the field's first byte. */
  offset?: number;
  /** The field's name, in sans under its bytes. A type or range after " · " goes under it in mono: "magic · u32". */
  name: string;
  /** Known bytes as hex pairs. */
  bytes?: readonly string[];
  /** Bytes whose value isn't fixed: drawn as outlines. */
  unknown?: number;
  /** A long run shown as one bar instead of squares, such as a string or a repeated block. */
  span?: string;
}

interface ByteLayoutProps {
  /** The fields in file order. Each takes the next series colour. */
  fields: readonly ByteField[];
  /** What the bytes are, in words, for screen readers. */
  label: string;
}

export function ByteLayout({ fields, label }: ByteLayoutProps) {
  return (
    <ol className="flex flex-wrap items-start gap-x-5 gap-y-5" aria-label={label}>
      {fields.map((field, index) => (
        <Field key={`${field.offset}-${field.name}`} field={field} color={series(index)} />
      ))}
    </ol>
  );
}

function Field({ field, color }: { field: ByteField; color: string }) {
  const [name, type] = field.name.split(' · ');

  return (
    <li className="min-w-0">
      {/* The bracket is as wide as the bytes, even when the name under it is wider. */}
      <div className="w-fit max-w-full">
        <p className={`mb-1.5 h-4 ${DATA}`}>{field.offset ?? ''}</p>
        <div className="flex flex-wrap gap-0.75">
          {/* In groups of four that never split, so a long field wraps between words, not inside one. */}
          {inGroups([
            ...(field.bytes ?? []).map((byte, index) => (
              <Cell key={`b${index}`} color={color}>
                {byte}
              </Cell>
            )),
            ...Array.from({ length: field.unknown ?? 0 }, (_, index) => <Cell key={`u${index}`} color={color} look="outline" />),
          ]).map((group, index) => (
            <Cells key={index}>{group}</Cells>
          ))}
          {/* Not a wide Cell: a long span has to shrink and wrap, and words in it are sans. */}
          {field.span && (
            <span className={`${CELL_HEIGHT} flex min-w-0 items-center px-2.5 ${face(field.span)} font-medium wrap-anywhere`} style={{ background: color, color: inkOn(color) }}>
              {field.span}
            </span>
          )}
        </div>
        <Bracket />
      </div>
      <p className="mt-1.5 leading-snug">
        {/* The name is a label, so sans; its type or range under it is data, so mono. */}
        <span className={`block ${LABEL}`}>{name}</span>
        {type && <span className={`block ${DATA}`}>{type}</span>}
      </p>
    </li>
  );
}
