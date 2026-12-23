import { useCallback, useEffect, useRef, useState } from 'react';
import type { SearchDoc } from '@/lib/search';

/**
 * The index from `/search.json`, or null until it has loaded. The menu itself only
 * arrives when someone reaches for it (client-wanted.ts), so the index is fetched right behind it.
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

  // Once when the menu arrives, and again on opening if that failed.
  useEffect(load, [load, wanted]);

  return docs;
}
