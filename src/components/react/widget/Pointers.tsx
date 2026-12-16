import { Bar, DATA, face, isCode, NAME, series } from './parts';

/*
 * A few objects in memory and the pointers between them: a linked list, an object and its vtable,
 * heap chunks on a free list, the dangling pointer of a use-after-free. The objects are stacked in
 * the order given, each its name over its fields as one-cell bars. A pointer is a line in the gutter
 * to their left, from the field that holds it to the first field of the object it points at, drawn
 * as `Blocks` draws its jumps; a pointer to a freed object is dashed. For up to about four pointers.
 * One CSS grid with a row for every field, so a line starts at exactly its field. No JS.
 */

export interface PointerField {
  /** The field's name, at the left of its bar: next, _vptr, size. */
  name: string;
  /** What it holds, at the right of its bar: an address, a number. */
  value?: string;
  /** Makes it a pointer: the id of the object it points at (its own object's id for a pointer to itself). */
  to?: string;
  /** Fills it with `series(mark)`: the field the post is about, such as the overwritten pointer. */
  mark?: number;
}

export interface PointerObject {
  /** What pointers refer to it by. */
  id: string;
  /** Its name, over its fields: a type (net::Session) or words (fake vtable). */
  name: string;
  /** Where it is, at the right of its name. */
  address?: string;
  /** It has been freed: still drawn, greyed, and a pointer to it dangles (dashed). */
  freed?: boolean;
  /** Its fields, top to bottom. */
  fields: readonly PointerField[];
}

/** Where a pointer meets a bar: which way its line runs from there, and how far out its lane is. */
interface End {
  pointer: number;
  lane: number;
  up: boolean;
  leaves: boolean;
}

// Pointers take a lane each, 14px apart, as Blocks' jumps do. Every name and every field is a row of
// its own, with the gaps between them rows too, so a line runs unbroken through the rows it passes.
const LANE = 14;

export function Pointers({ label, objects }: { label: string; objects: readonly PointerObject[] }) {
  const at = new Map<string, number>();
  objects.forEach((object, index) => {
    if (at.has(object.id)) throw new Error(`Pointers "${label}": two objects have the id "${object.id}".`);
    if (object.fields.length === 0) throw new Error(`Pointers "${label}": "${object.id}" has no fields to draw.`);
    at.set(object.id, index);
  });

  // The rows: a name, 6px, the fields 3px apart (as MemoryMap's regions are), and 20px to the next object.
  const tracks: string[] = [];
  const nameRow: number[] = [];
  const fieldRow: number[][] = [];
  objects.forEach((object, index) => {
    if (index > 0) tracks.push('20px');
    tracks.push('auto');
    nameRow.push(tracks.length);
    tracks.push('6px');
    fieldRow.push(
      object.fields.map((_, field) => {
        if (field > 0) tracks.push('3px');
        tracks.push('auto');
        return tracks.length;
      }),
    );
  });

  const pointers = objects.flatMap((object, index) =>
    object.fields.flatMap((field, fieldIndex) => {
      if (field.to === undefined) return [];
      const target = at.get(field.to);
      if (target === undefined) throw new Error(`Pointers "${label}": "${object.id}.${field.name}" points at "${field.to}", which isn't one of the objects.`);
      return [{ a: fieldRow[index]![fieldIndex]!, b: fieldRow[target]![0]!, target, dangles: objects[target]!.freed === true }];
    }),
  );
  const count = pointers.length;

  // The shortest pointer gets the lane nearest the bars.
  const lanes = pointers.map((_, index) => index).sort((x, y) => Math.abs(pointers[x]!.a - pointers[x]!.b) - Math.abs(pointers[y]!.a - pointers[y]!.b) || x - y);
  const laneOf = new Map(lanes.map((pointer, lane) => [pointer, lane]));

  // Several lines meeting one bar share its edge, spread evenly about the middle so none cross, as in
  // Blocks: a pointer to its own bar uppermost, then lines running up, then lines running down.
  const ends = new Map<number, End[]>();
  const endsAt = (row: number) => ends.get(row) ?? ends.set(row, []).get(row)!;
  pointers.forEach((pointer, index) => {
    const lane = laneOf.get(index)!;
    // A field pointing at its own bar leaves it low and lands high.
    endsAt(pointer.a).push({ pointer: index, lane, up: pointer.b < pointer.a, leaves: true });
    endsAt(pointer.b).push({ pointer: index, lane, up: pointer.a <= pointer.b, leaves: false });
  });
  const port = new Map<string, number>();
  for (const list of ends.values()) {
    const rank = (end: End) => (pointers[end.pointer]!.a === pointers[end.pointer]!.b ? (end.leaves ? 1 : 0) : end.up ? 2 : 3);
    list.sort((x, y) => rank(x) - rank(y) || (x.up ? x.lane - y.lane : y.lane - x.lane));
    list.forEach((end, index) => port.set(`${end.pointer}:${end.leaves}`, ((index + 1) / (list.length + 1)) * 100));
  }

  return (
    <div
      className="grid"
      style={{
        // The bars are kept to a reading width, so a value is never far from its name.
        gridTemplateColumns: `${count ? `repeat(${count}, ${LANE}px) ` : ''}minmax(0, 22rem)`,
        gridTemplateRows: tracks.join(' '),
      }}
      role="group"
      aria-label={label}
    >
      {objects.map((object, index) => (
        <ObjectRows key={object.id} object={object} column={count + 1} nameRow={nameRow[index]!} fieldRows={fieldRow[index]!} objects={objects} at={at} />
      ))}
      {pointers.map((pointer, index) => (
        <Bracket key={index} lane={laneOf.get(index)!} count={count} a={pointer.a} b={pointer.b} from={port.get(`${index}:true`)!} to={port.get(`${index}:false`)!} dashed={pointer.dangles} />
      ))}
    </div>
  );
}

function ObjectRows({ object, column, nameRow, fieldRows, objects, at }: { object: PointerObject; column: number; nameRow: number; fieldRows: number[]; objects: readonly PointerObject[]; at: Map<string, number> }) {
  const tone = object.freed ? 'text-mute' : 'text-ink';
  return (
    <>
      <p className="flex min-w-0 items-baseline justify-between gap-3" style={{ gridRow: nameRow, gridColumn: column }}>
        <span className={`min-w-0 wrap-anywhere ${isCode(object.name) ? `${face(object.name)} ${tone}` : object.freed ? 'text-xs text-mute' : NAME}`}>
          {object.name}
          {object.freed && <span className="sr-only"> (freed)</span>}
        </span>
        {object.address && <span className={`flex-none ${DATA}`}>{object.address}</span>}
      </p>
      {object.fields.map((field, index) => {
        const target = field.to === undefined ? undefined : objects[at.get(field.to)!]!;
        return (
          <div key={`${index}-${field.name}`} className="min-w-0" style={{ gridRow: fieldRows[index], gridColumn: column }}>
            <Bar
              look={object.freed ? 'empty' : field.mark === undefined ? 'open' : 'filled'}
              color={object.freed || field.mark === undefined ? undefined : series(field.mark)}
              name={field.name}
              data={field.value}
              mono
            />
            {target && <span className="sr-only">{`Points to ${target.name}${target.freed ? ', which has been freed' : ''}.`}</span>}
          </div>
        );
      })}
    </>
  );
}

/** One pointer: a stub out of its field, a line along its lane, a stub with a head into the other bar. */
function Bracket({ lane, count, a, b, from, to, dashed }: { lane: number; count: number; a: number; b: number; from: number; to: number; dashed: boolean }) {
  const column = count - lane;
  const stubs = `${column} / ${count + 1}`;
  const down = b > a;

  if (a === b) {
    return (
      <span className="relative" style={{ gridRow: a, gridColumn: stubs }} aria-hidden="true">
        <Line top={Math.min(from, to)} bottom={100 - Math.max(from, to)} dashed={dashed} />
        <Stub at={from} dashed={dashed} />
        <Stub at={to} dashed={dashed} head />
      </span>
    );
  }

  return (
    <>
      <span className="relative" style={{ gridRow: a, gridColumn: stubs }} aria-hidden="true">
        <Line top={down ? from : 0} bottom={down ? 0 : 100 - from} dashed={dashed} />
        <Stub at={from} dashed={dashed} />
      </span>
      {/* The rows it passes, and the gaps between them. */}
      <span className="relative" style={{ gridRow: `${Math.min(a, b) + 1} / ${Math.max(a, b)}`, gridColumn: column }} aria-hidden="true">
        <Line top={0} bottom={0} dashed={dashed} />
      </span>
      <span className="relative" style={{ gridRow: b, gridColumn: stubs }} aria-hidden="true">
        <Line top={down ? 0 : to} bottom={down ? 100 - to : 0} dashed={dashed} />
        <Stub at={to} dashed={dashed} head />
      </span>
    </>
  );
}

function Line({ top, bottom, dashed }: { top: number; bottom: number; dashed: boolean }) {
  return <span className={`absolute left-0 ${dashed ? 'border-l border-dashed border-ink' : 'w-px bg-ink'}`} style={{ top: `${top}%`, bottom: `${bottom}%` }} />;
}

function Stub({ at, dashed, head = false }: { at: number; dashed: boolean; head?: boolean }) {
  return (
    <span className="absolute inset-x-0 h-px" style={{ top: `${at}%` }}>
      <span className={`absolute inset-x-0 top-0 ${dashed ? 'border-t border-dashed border-ink' : 'h-px bg-ink'}`} />
      {head && <span className="absolute right-0 -top-1 h-2.25 w-1.25 bg-ink [clip-path:polygon(0_0,100%_50%,0_100%)]" />}
    </span>
  );
}
