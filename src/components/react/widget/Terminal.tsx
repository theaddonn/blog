/*
 * Something run in a shell and what it printed. Listing's rows on the sunken grey, with no frame,
 * title bar or coloured dots: a command in ink after a quiet $, its output in the body grey exactly
 * as given. A long line scrolls inside the block, never the page. No JS.
 */

export interface TerminalLine {
  /** A command, as typed. */
  run?: string;
  /** What it printed; may hold several lines. Spaces and line breaks are kept. */
  out?: string;
}

export function Terminal({ label, lines }: { label: string; lines: readonly TerminalLine[] }) {
  return (
    <div className="scrolls overflow-x-auto bg-sunken" role="group" aria-label={label}>
      {/* As wide as the longest line, so the padding stays on the right when it scrolls. */}
      <div className="w-max min-w-full px-3.75 py-3 font-mono text-2xs leading-6">
        {lines.map((line, index) => (
          <div key={index}>
            {line.run !== undefined && (
              // 12px between one command's output and the next command.
              <p className={`whitespace-pre text-ink ${index > 0 && lines[index - 1]?.out !== undefined ? 'mt-3' : ''}`}>
                <span className="text-mute select-none" aria-hidden="true">
                  {'$ '}
                </span>
                {line.run}
              </p>
            )}
            {line.out !== undefined && <p className="whitespace-pre text-body">{line.out}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
