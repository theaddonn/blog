import { SCOPES, type Scope } from '@/lib/search';

interface Props {
  scope: Scope;
  onChange: (scope: Scope) => void;
  /** How many results each filter has, or nothing while there's no query. */
  counts?: Record<Scope, number>;
}

export function ScopeTabs({ scope, onChange, counts }: Props) {
  return (
    <div className="cmd-scopes flex items-center gap-1.5 overflow-x-auto border-b border-line px-3.5 pb-2.5" role="tablist" aria-label="Filter">
      {SCOPES.map((id) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={scope === id}
          className="cmd-scope"
          data-empty={counts?.[id] === 0 || undefined}
          onClick={() => onChange(id)}
          // Keeps focus in the search box, so typing carries on after a click.
          onMouseDown={(e) => e.preventDefault()}
        >
          {id}
          {counts && <span className="cmd-count">{counts[id]}</span>}
        </button>
      ))}
    </div>
  );
}
