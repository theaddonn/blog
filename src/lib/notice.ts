/**
 * A short notice at the bottom of the window: something was done ("link copied") or couldn't be
 * ("sign in to vote"). It says its piece and goes, so nothing is left on the page afterwards. One
 * at a time; a new one takes the place of the one showing. Plain DOM (the box is in Base.astro),
 * so every island and script on a page can use it.
 */

interface Options {
  /** How long it stays, in milliseconds. */
  ms?: number;
  /** Something to do about it, as a button in the notice. */
  action?: { label: string; run: () => void };
}

let timer = 0;

export function notice(text: string, { ms = 3500, action }: Options = {}): void {
  const box = document.getElementById('notices');
  if (!box) return;

  const item = document.createElement('div');
  item.className = 'notice';
  const words = document.createElement('span');
  words.textContent = text;
  item.append(words);

  const leave = () => {
    window.clearTimeout(timer);
    item.remove();
  };
  // With something to press it stays a little longer, and waits while the pointer is on it.
  const wait = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(leave, action ? ms + 2500 : ms);
  };

  if (action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = action.label;
    button.addEventListener('click', () => {
      leave();
      action.run();
    });
    item.append(button);
  }
  item.addEventListener('pointerenter', () => window.clearTimeout(timer));
  item.addEventListener('pointerleave', wait);

  box.replaceChildren(item);
  wait();
}
