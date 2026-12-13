import { countOf } from './plural';

/** Keyboard hints, and the number of results once there's a query. */
export function Footer({ resultCount }: { resultCount?: number }) {
  return (
    <div className="cmd-footer">
      <span>
        <kbd>↑</kbd>
        <kbd>↓</kbd> move
      </span>
      <span>
        <kbd>↵</kbd> open
      </span>
      <span className="max-sm:hidden">
        <kbd>tab</kbd> filter
      </span>
      <span className="ml-auto">{resultCount !== undefined && countOf(resultCount, 'result')}</span>
    </div>
  );
}
