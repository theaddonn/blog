import { Bracket, Cell, Cells, DATA, inGroups, LABEL, series } from './parts';

/*
 * The bits of a byte or a register split into named fields, most significant bit first. Drawn like
 * a byte layout with one square per bit: each field has its first and last bit numbers above, a
 * bracket under its bits, and its name (and a note such as "0 = off") under that. No JS.
 */

export interface BitFieldPart {
  /** The field's name, in words. */
  name: string;
  /** How many bits wide it is. */
  bits: number;
  /** The bits as 0s and 1s, most significant first. Without it the bits are drawn as outlines. */
  value?: string;
  /** Data under the name, in mono, such as "0 = off". */
  note?: string;
  /** Bits with no meaning: drawn as empty boxes, without colour. */
  reserved?: boolean;
}

export function BitField({ fields, label }: { fields: readonly BitFieldPart[]; label: string }) {
  const total = fields.reduce((sum, field) => sum + field.bits, 0);
  let high = total - 1;
  let colored = 0;

  return (
    <ol className="flex flex-wrap items-start gap-5" aria-label={label}>
      {fields.map((field, index) => {
        const first = high;
        high -= field.bits;
        // Reserved fields take no colour, so the colours run on without a gap.
        const color = field.reserved ? undefined : series(colored++);
        return <Field key={`${index}-${field.name}`} field={field} first={first} color={color} />;
      })}
    </ol>
  );
}

function Field({ field, first, color }: { field: BitFieldPart; first: number; color?: string }) {
  const last = first - field.bits + 1;
  const look = field.reserved ? 'empty' : field.value ? 'filled' : 'outline';
  const bits = Array.from({ length: field.bits }, (_, index) => field.value?.[index]);

  return (
    <li className="min-w-0">
      {/* The bracket is as wide as the bits, even when the name under it is wider. */}
      <div className="w-fit max-w-full">
        <p className={`mb-1.5 flex h-4 justify-between gap-3 ${DATA}`}>
          <span>{first}</span>
          {last !== first && <span>{last}</span>}
        </p>
        <div className="flex flex-wrap gap-0.75">
          {/* In fours that never split, like the bytes of a long field. */}
          {inGroups(bits).map((group, groupIndex) => (
            <Cells key={groupIndex}>
              {group.map((bit, bitIndex) => (
                <Cell key={bitIndex} color={color} look={look}>
                  {bit}
                </Cell>
              ))}
            </Cells>
          ))}
        </div>
        <Bracket />
      </div>
      <p className="mt-1.5 leading-snug">
        <span className={`block ${LABEL}`}>{field.name}</span>
        {field.note && <span className={`block ${DATA}`}>{field.note}</span>}
      </p>
    </li>
  );
}
