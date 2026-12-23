/**
 * A commenter's picture: their GitHub or Discord avatar, passed on by the site's own server
 * (worker/avatars.ts). Without one, or if it doesn't come, a little disc of dots in one of the figure
 * colours, picked from their id so it stays the same.
 */

import { useState, type CSSProperties } from 'react';
import { SERIES_COLORS } from '@/components/react/widget/colors';

// The figure colours, not the area ones: a person isn't an area. Not the last (grey): next to real
// photos a grey disc looks like a picture that failed to load.
const COLORS = SERIES_COLORS.slice(0, 4);

function hash(text: string) {
  let value = 2166136261;
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return value >>> 0;
}

// Dots on a hexagonal grid, cut to a circle: the same dots as the panel on the home page. Few
// and big, so they stay crisp at the size of a line of text.
const DOTS = (() => {
  const dots: [number, number][] = [];
  for (let row = -3; row <= 3; row++) {
    for (let col = -3; col <= 3; col++) {
      const x = 12 + (col + (row % 2 ? 0.5 : 0)) * 3.6;
      const y = 12 + row * 3.1;
      if ((x - 12) ** 2 + (y - 12) ** 2 <= 10.4 ** 2) dots.push([x, y]);
    }
  }
  return dots;
})();

export function Avatar({ id, src, size = 22 }: { id: string; src: string | null; size?: number }) {
  // Which one failed, not that one did: signing in again can bring a new picture while this stays on the page.
  const [failed, setFailed] = useState<string | null>(null);
  if (src && src !== failed) {
    return <img src={src} onError={() => setFailed(src)} alt="" width={size} height={size} className="flex-none rounded-full ring-1 ring-line dark:ring-line-strong" loading="lazy" />;
  }
  const seed = hash(id);
  // Colour and pattern come from different bits, so people who share a colour still differ: the dots
  // grow from small to large in one of eight directions, like the stipple on the home page.
  const color = COLORS[(seed >>> 8) % COLORS.length];
  const angle = ((seed & 7) * Math.PI) / 4;
  const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
  return (
    // The colour goes in through a variable so dark mode can lift the darker ones (global.css).
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="avatar-dots flex-none" style={{ '--dots': color } as CSSProperties}>
      {DOTS.map(([x, y], index) => {
        const along = ((x - 12) * dx + (y - 12) * dy) / 10.2; // -1 to 1
        return <circle key={index} cx={x} cy={y} r={0.85 + 0.45 * (along + 1)} />;
      })}
    </svg>
  );
}
