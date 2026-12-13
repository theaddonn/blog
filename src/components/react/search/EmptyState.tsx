import { Command } from 'cmdk';
import { countOf } from './plural';

interface Props {
  query: string;
  /** How many results there would be with no filter. */
  everywhere: number;
  /** Only when a filter is hiding results. */
  onShowEverything?: () => void;
}

/** What the list says when nothing matches: either that a filter is in the way, or what to try instead. */
export function EmptyState({ query, everywhere, onShowEverything }: Props) {
  return (
    <Command.Empty className="px-4 py-12 text-center">
      <p className="text-base text-ink">nothing for “{query}”</p>
      {onShowEverything && everywhere > 0 ? (
        <button type="button" className="mt-2 text-xs text-accent" onClick={onShowEverything}>
          {countOf(everywhere, 'result')} in all
        </button>
      ) : (
        <p className="mt-1 text-xs text-mute">try fewer words, or a name from a post</p>
      )}
    </Command.Empty>
  );
}
