import { useCallback, useEffect, useRef, useState } from 'react';
import type { SearchDoc } from '@/lib/search';

/**
 * The index from `/search.json`, or null until it has loaded. It's fetched while the page is idle so
 * the first search is instant, or straight away if the menu is opened before that.
 */
export function useSearchIndex(url: string, wanted: boolean): SearchDoc[] | null {
  const [docs, setDocs] = useState<SearchDoc[] | null>(null);
  const request = useRef<Promise<void> | null>(null);

  const load = useCallback(() => {
    request.current ??= fetch(url)
      .then((response) => response.json())
      .then(setDocs)
      .catch(() => {
        // Let the next attempt try again rather than keep the failure.
        request.current = null;
      });
  }, [url]);

  useEffect(() => whenIdle(load), [load]);
  useEffect(() => {
    if (wanted) load();
  }, [wanted, load]);

  return docs;
}

/** Runs the callback once the browser has nothing better to do, and returns a way to cancel it. */
function whenIdle(callback: () => void): () => void {
  // Safari has no requestIdleCallback.
  if (!('requestIdleCallback' in window)) {
    const timer = setTimeout(callback, 2000);
    return () => clearTimeout(timer);
  }
  const handle = requestIdleCallback(callback, { timeout: 4000 });
  return () => cancelIdleCallback(handle);
}
