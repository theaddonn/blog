/**
 * Runs `start` on the page as it is now, and again on every page that takes its place (the router
 * swaps pages without loading the document again). What it returns is run when that page goes.
 *
 * For what should work as soon as its script is here: `astro:page-load` waits for every picture.
 */
export function onEachPage(start: () => (() => void) | void): void {
  let stop = start();
  document.addEventListener('astro:before-swap', () => {
    stop?.();
    stop = undefined;
  });
  document.addEventListener('astro:after-swap', () => {
    stop = start();
  });
}
