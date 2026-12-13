import { countOf } from './plural';

/** Keyboard hints, and the number of results once there's a query. */
export function Footer({ resultCount }: { resultCount?: number }) {
  return (
    <div className="cmd-footer">
      {/* Keys are no use on a touch screen. */}
      <span className="cmd-keys">
        <kbd>↑</kbd>
        <kbd>↓</kbd> move
      </span>
      <span className="cmd-keys">
        <kbd>↵</kbd> open
      </span>
      <span className="cmd-keys max-sm:hidden">
        <kbd>tab</kbd> filter
      </span>
      <span className="ml-auto">{resultCount !== undefined && countOf(resultCount, 'result')}</span>
    </div>
  );
}
