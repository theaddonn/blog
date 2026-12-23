import { useEffect, useSyncExternalStore } from 'react';
import { arriveAt, discussion, LOADING, subscribe } from './api';

/** The post's votes and comments, as they change. */
export function useDiscussion(post: string) {
  useEffect(() => arriveAt(post), [post]);
  // Hydration has to start from what the server rendered (loading), even if the post's bar has
  // already fetched the data.
  return useSyncExternalStore(subscribe, () => discussion(post), () => LOADING);
}
