/**
 * Hooks that follow what the browser is doing: motion settings, the colour
 * theme, and whether something can be seen at all.
 *
 * The server never knows any of these, so each starts from a safe guess and
 * picks up the real value once the page is running.
 */

import { useEffect, useState, useSyncExternalStore, type RefObject } from 'react';

const reducedMotionQuery = () => window.matchMedia('(prefers-reduced-motion: reduce)');

function subscribeToReducedMotion(onChange: () => void) {
  const query = reducedMotionQuery();
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/** Whether the visitor asked for less motion, including changes while the page is open. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribeToReducedMotion, () => reducedMotionQuery().matches, () => false);
}

const stackedQuery = () => window.matchMedia('(width < 40rem)');

function subscribeToStacked(onChange: () => void) {
  const query = stackedQuery();
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/** Whether the screen is narrow enough that the list of areas sits under the drawing (phones). */
export function useStacked(): boolean {
  return useSyncExternalStore(subscribeToStacked, () => stackedQuery().matches, () => false);
}

function subscribeToTheme(onChange: () => void) {
  // The theme toggle in the header flips data-theme on <html>.
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

/** Whether the page is in its dark theme. */
export function useDarkTheme(): boolean {
  return useSyncExternalStore(subscribeToTheme, () => document.documentElement.dataset.theme === 'dark', () => false);
}

function subscribeToPageVisibility(onChange: () => void) {
  document.addEventListener('visibilitychange', onChange);
  return () => document.removeEventListener('visibilitychange', onChange);
}

/** Whether the element is in the viewport and its tab is the one in front. */
export function useOnScreen(ref: RefObject<Element | null>, { rootMargin = '0px', threshold = 0 } = {}): boolean {
  const [inViewport, setInViewport] = useState(true);
  const pageVisible = useSyncExternalStore(subscribeToPageVisibility, () => !document.hidden, () => true);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setInViewport(entry?.isIntersecting ?? true), { rootMargin, threshold });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, rootMargin, threshold]);

  return inViewport && pageVisible;
}
