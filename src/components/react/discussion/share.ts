/** Handing a link on, and asking someone to sign in: shared by the post's bar and the comments. */

import { notice } from '@/lib/notice';
import { track } from '@/lib/stats/track';

/** The page's own address, without what a visit adds to it. */
export const pageUrl = () => document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href ?? location.href.split('#')[0]!;

/* Firefox on Android never settles a share (the system doesn't tell it how the sheet closed), and it
   allows one share at a time per `navigator`, so every later share on the page is refused with an
   InvalidStateError. An iframe of the page's own origin has a `navigator` of its own and, if it is
   there when the tap lands, the tap's permission to open a sheet. So while a share is pending one
   empty frame is kept ready, and a refused share goes through it. Each frame is good for one share. */
let spare: HTMLIFrameElement | undefined;
let used: HTMLIFrameElement | undefined;

function readySpare() {
  if (spare?.isConnected) return; // a page change takes the frame with the old <body>
  spare = document.createElement('iframe');
  spare.hidden = true;
  spare.tabIndex = -1;
  spare.setAttribute('aria-hidden', 'true');
  document.body.append(spare);
}

/** Opens the system's share sheet. Settles when the browser says how it went, which Firefox never does. */
async function openSheet(data: ShareData) {
  const frame = spare?.isConnected ? spare : undefined; // only a frame that was there for the tap will do
  try {
    const sheet = navigator.share(data);
    readySpare();
    await sheet;
  } catch (error) {
    const through = frame?.contentWindow?.navigator;
    if (!(error instanceof DOMException && error.name === 'InvalidStateError') || !through || !('share' in through)) throw error;
    used?.remove(); // the frame of the share before this one; its sheet is long closed
    used = frame;
    spare = undefined;
    const sheet = through.share(data);
    readySpare();
    await sheet;
  }
  // The browser does report back (Chrome, Safari): nothing is stuck, so no frame is needed.
  spare?.remove();
  used?.remove();
  spare = used = undefined;
}

/** The system's share sheet on a phone; elsewhere the link is copied. */
/**
 * The link as it is handed on: tagged, so the statistics can tell a visit that followed a shared
 * link from one that was typed. The page takes the tag off its address again on arrival.
 */
function tagged(link: string) {
  const url = new URL(link);
  url.searchParams.set('s', 'share');
  return url.href;
}

export async function shareLink(link: string, title = document.title) {
  const url = tagged(link);
  const what = link.includes('#') ? 'comments' : 'post';
  if ('share' in navigator && matchMedia('(pointer: coarse)').matches) {
    try {
      // Counted when the sheet is asked for: Firefox never says how it closed.
      track('share', `sheet ${what}`);
      await openSheet({ title, url });
      return;
    } catch (error) {
      // Closing the sheet is an answer. Anything else is the sheet not opening, so copy the link instead.
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    track('share', `copy ${what}`);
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
