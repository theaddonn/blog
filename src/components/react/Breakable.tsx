import { Fragment, type ReactNode } from 'react';

/**
 * Code text that wraps like a reader would split it. Lines break at spaces first; a name of up to
 * `whole` characters never breaks (it fits on any line), so `TransformPrevSnapshot` moves to the next
 * line whole rather than splitting at `Prev`. A longer name breaks at its strongest joins first,
 * after `::`, `/` and `.` (never after a leading dot), so `controller.render.villager_v3_base`
 * splits into `controller.render.` and `villager_v3_base`; only a piece that is still too long
 * also breaks after `_` and between camelCase words.
 */
export function Breakable({ text, whole = 32 }: { text: string; whole?: number }) {
  return text.split(/(\s+)/).map((token, index) => {
    if (/^\s*$/.test(token)) return token;
    return <Fragment key={index}>{pieces(token, whole)}</Fragment>;
  });
}

const STRONG = /(?<=::|\S[/.])/;
const WEAK = /(?<=[a-z0-9])(?=[A-Z])|(?<=\S_)/;

function pieces(token: string, whole: number): ReactNode {
  if (token.length <= whole) return <span className="whitespace-nowrap">{token}</span>;
  const strong = token.split(STRONG);
  const parts = strong.length > 1 ? strong : token.split(WEAK);
  return parts.map((part, at) => (
    <Fragment key={at}>
      {at > 0 && <wbr />}
      {strong.length > 1 ? pieces(part, whole) : part}
    </Fragment>
  ));
}
