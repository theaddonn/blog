import { useSyncExternalStore } from 'react';

const MAX_DEPTH = 5;
/** On a phone each level costs a bigger share of the width, so threads open on their own sooner. */
const MAX_DEPTH_NARROW = 3;
const narrowQuery = '(width < 40rem)';
const subscribeNarrow = (onChange: () => void) => {
  const query = matchMedia(narrowQuery);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};
export const useMaxDepth = () =>
  useSyncExternalStore(subscribeNarrow, () => (matchMedia(narrowQuery).matches ? MAX_DEPTH_NARROW : MAX_DEPTH), () => MAX_DEPTH);
