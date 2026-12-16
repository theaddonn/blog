/** Handing a link on, and asking someone to sign in: shared by the post's bar and the comments. */

import { notice } from '@/lib/notice';

/** The page's own address, without what a visit adds to it. */
export const pageUrl = () => document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href ?? location.href.split('#')[0]!;

/** The system's share sheet on a phone; elsewhere the link is copied. */
export async function shareLink(url: string, title = document.title) {
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ title, url });
      return;
    } catch (error) {
      // Closing the sheet is an answer. Anything else is the sheet not opening, so copy the link instead:
      // Firefox on Android never settles a share that went to an app, and refuses every one after it.
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    notice('link copied');
  } catch {
    notice("couldn't copy the link");
  }
}

/** For a notice about something that needs an account: goes to the sign-in buttons over the comments. */
export const signIn = {
  label: 'sign in',
  run() {
    const panel = document.querySelector<HTMLElement>('[data-sign-in]');
    panel?.scrollIntoView({ block: 'center' });
    panel?.querySelector('button')?.focus({ preventScroll: true });
  },
};
