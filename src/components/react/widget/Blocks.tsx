import { QUIET, series, VALUE } from './parts';

/*
 * The blocks of a function and the jumps between them: control flow, small. The blocks are stacked
 * in code order; each jump is a bracket in the gutter to their left, from the edge of the block it
 * leaves to the edge of the block it lands on. Falling through to the next block is not drawn.
 * Laid out on a CSS grid, so the brackets find the blocks whatever their heights. No JS.
 */

export interface Block {
  /** What jumps refer to it by. */
  id: string;
  /** Its name, above its lines: a label, an address. */
  title?: string;
  /** Its instructions, one per line. Mono. */
  lines: readonly string[];
  /** A series index: a bar down its left edge. */
  mark?: number;
}

export interface Jump {
  /** The id of the block it leaves. */
  from: string;
  /** The id of the block it lands on. */
  to: string;
  /** A few quiet words: when it is taken. */
  text?: string;
}

/** Where a bracket meets a block: which way its line runs from there, and how far out its lane is. */
interface End {
  jump: number;
  lane: number;
  up: boolean;
  leaves: boolean;
}

// Jumps take a lane each, 14px apart; the rows alternate blocks and the 12px between them, so a
// bracket can run unbroken through the rows it passes.
const LANE = 14;
const row = (block: number) => 2 * block + 1;

export function Blocks({ label, blocks, jumps }: { label: string; blocks: readonly Block[]; jumps: readonly Jump[] }) {
  const at = new Map(blocks.map((block, index) => [block.id, index]));
  const known = jumps.map((jump) => ({ ...jump, a: at.get(jump.from) ?? -1, b: at.get(jump.to) ?? -1 })).filter((jump) => jump.a >= 0 && jump.b >= 0);

  // The shortest jump gets the lane nearest the blocks.
  const lanes = known.map((_, index) => index).sort((x, y) => Math.abs(known[x]!.a - known[x]!.b) - Math.abs(known[y]!.a - known[y]!.b) || x - y);
  const laneOf = new Map(lanes.map((jump, lane) => [jump, lane]));
  const count = known.length;

  // Several brackets meeting one block share its edge, spread evenly about the middle so none cross:
  // a jump to the block itself uppermost (it is in the innermost lane), then lines running up, then
  // lines running down, with the inner lane nearest the turn.
  const ends = blocks.map(() => [] as End[]);
  known.forEach((jump, index) => {
    const lane = laneOf.get(index)!;
    // A jump from a block to itself leaves it low and lands high.
    ends[jump.a]!.push({ jump: index, lane, up: jump.b < jump.a, leaves: true });
    ends[jump.b]!.push({ jump: index, lane, up: jump.a <= jump.b, leaves: false });
  });
  const port = new Map<string, number>();
  for (const list of ends) {
    const rank = (end: End) => (known[end.jump]!.a === known[end.jump]!.b ? (end.leaves ? 1 : 0) : end.up ? 2 : 3);
    list.sort((x, y) => rank(x) - rank(y) || (x.up ? x.lane - y.lane : y.lane - x.lane));
    list.forEach((end, index) => port.set(`${end.jump}:${end.leaves}`, ((index + 1) / (list.length + 1)) * 100));
  }

  return (
    <div
      className="grid"
      style={{
        gridTemplateColumns: `repeat(${count}, ${LANE}px) minmax(0, max-content)`,
        gridTemplateRows: blocks.map(() => 'auto').join(' 12px '),
      }}
      role="group"
      aria-label={label}
    >
      {blocks.map((block, index) => {
        const texts = ends[index]!.filter((end) => end.leaves).map((end) => known[end.jump]!.text).filter(Boolean);
        return (
          <div
            key={block.id}
            className={`flex min-w-0 items-start justify-between gap-5 overflow-x-auto border border-line-strong px-3 py-2 ${block.mark === undefined ? '' : 'border-l-3'}`}
            style={{ gridRow: row(index), gridColumn: count + 1, borderLeftColor: block.mark === undefined ? undefined : series(block.mark) }}
          >
            <div>
              {block.title && <p className={`leading-6 ${QUIET}`}>{block.title}</p>}
              {block.lines.map((line, at) => (
                <p key={at} className={`whitespace-pre leading-6 ${VALUE}`}>
                  {line}
                </p>
              ))}
              <span className="sr-only">
                {known
                  .filter((jump) => jump.a === index)
                  .map((jump) => `Jumps to ${blocks[jump.b]!.title ?? jump.to}${jump.text ? ` (${jump.text})` : ''}.`)
                  .join(' ')}
              </span>
            </div>
            {/* The gutter is a few 14px lanes, too narrow for words, so a jump's text sits in its block's top right corner. */}
            {texts.length > 0 && (
              <div className={`flex-none text-right leading-6 ${QUIET}`} aria-hidden="true">
                {texts.map((text, at) => (
                  <p key={at}>{text}</p>
                ))}
              </div>
            )}
          </div>
        );
      })}
      {known.map((jump, index) => (
        <Bracket key={index} lane={laneOf.get(index)!} count={count} a={jump.a} b={jump.b} from={port.get(`${index}:true`)!} to={port.get(`${index}:false`)!} />
      ))}
    </div>
  );
}

/** One jump: a stub out of its block, a line down its lane, a stub with a head into the other block. */
function Bracket({ lane, count, a, b, from, to }: { lane: number; count: number; a: number; b: number; from: number; to: number }) {
  const column = count - lane;
  const stubs = `${column} / ${count + 1}`;
  const down = b > a;

  if (a === b) {
    return (
      <span className="relative" style={{ gridRow: row(a), gridColumn: stubs }} aria-hidden="true">
        <Line top={Math.min(from, to)} bottom={100 - Math.max(from, to)} />
        <Stub at={from} />
        <Stub at={to} head />
      </span>
    );
  }

  return (
    <>
      <span className="relative" style={{ gridRow: row(a), gridColumn: stubs }} aria-hidden="true">
        <Line top={down ? from : 0} bottom={down ? 0 : 100 - from} />
        <Stub at={from} />
      </span>
      {/* The rows it passes, and the gaps between them. */}
      <span className="relative" style={{ gridRow: `${row(Math.min(a, b)) + 1} / ${row(Math.max(a, b))}`, gridColumn: column }} aria-hidden="true">
        <Line top={0} bottom={0} />
      </span>
      <span className="relative" style={{ gridRow: row(b), gridColumn: stubs }} aria-hidden="true">
        <Line top={down ? 0 : to} bottom={down ? 100 - to : 0} />
        <Stub at={to} head />
      </span>
    </>
  );
}

function Line({ top, bottom }: { top: number; bottom: number }) {
  return <span className="absolute left-0 w-px bg-ink" style={{ top: `${top}%`, bottom: `${bottom}%` }} />;
}

function Stub({ at, head = false }: { at: number; head?: boolean }) {
  return (
    <span className="absolute inset-x-0 h-px bg-ink" style={{ top: `${at}%` }}>
      {head && <span className="absolute right-0 -top-1 h-2.25 w-1.25 bg-ink [clip-path:polygon(0_0,100%_50%,0_100%)]" />}
    </span>
  );
}
