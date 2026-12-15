import { Arrow, Cell, DATA, face, isCode, LABEL, QUIET, series, Swatch, VALUE } from './parts';

/*
 * The states something can be in and what moves it between them: a connection, a parser, a boot
 * sequence. A list rather than a drawn graph, since a graph laid out by hand goes wrong on a phone:
 * each state in its colour, and beside it one row per move (what causes it, an arrow, where it
 * leads). No JS.
 */

export interface StateMove {
  /** What causes the move: words (timeout) or an identifier (recv(FIN)). */
  on: string;
  /** The name of the state it leads to. */
  to: string;
}

export interface State {
  name: string;
  /** A few quiet words under the state. */
  note?: string;
  /** Where it can go from here. None means it ends here. */
  moves: readonly StateMove[];
}

export function States({ label, states }: { label: string; states: readonly State[] }) {
  const colorOf = (name: string) => {
    const index = states.findIndex((state) => state.name === name);
    return index < 0 ? undefined : series(index);
  };

  return (
    // The moves of every state share columns, so their arrows line up down the figure.
    <ol className="grid grid-cols-[auto_auto_minmax(0,1fr)] gap-x-2 gap-y-5 sm:grid-cols-[9rem_auto_auto_minmax(0,1fr)]" aria-label={label}>
      {states.map((state, index) => (
        <li key={state.name} className="col-span-full grid grid-cols-subgrid gap-y-2 sm:gap-y-1.5">
          {index === 0 && <p className={`col-span-full leading-4 ${DATA}`}>start</p>}
          <div className="col-span-full min-w-0 sm:col-span-1 sm:col-start-1 sm:mr-2">
            <div className="flex sm:block">
              <Cell color={series(index)} wide>
                <span className={`min-w-0 wrap-anywhere ${face(state.name)}`}>{state.name}</span>
              </Cell>
            </div>
            {state.note && <p className={`mt-1.5 ${QUIET}`}>{state.note}</p>}
          </div>
          <div className="col-span-full grid grid-cols-subgrid content-start gap-y-0.75 sm:col-span-3 sm:col-start-2">
            {state.moves.length === 0 ? (
              <p className={`col-span-full flex min-h-7 items-center sm:min-h-8 ${QUIET}`}>ends here</p>
            ) : (
              state.moves.map((move) => {
                const color = colorOf(move.to);
                return (
                  <p key={`${move.on}-${move.to}`} className="col-span-full grid min-h-7 grid-cols-subgrid items-center sm:min-h-8">
                    <span className={`min-w-0 wrap-break-word ${isCode(move.on) ? VALUE : LABEL}`}>{move.on}</span>
                    <Arrow />
                    <span className="flex min-w-0 items-center gap-2">
                      <Swatch color={color} look={color ? 'filled' : 'empty'} />
                      <span className={`min-w-0 wrap-break-word text-ink ${face(move.to)}`}>
                        <span className="sr-only">to </span>
                        {move.to}
                      </span>
                    </span>
                  </p>
                );
              })
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
