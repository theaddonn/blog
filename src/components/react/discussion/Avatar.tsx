/**
 * A commenter's picture: their GitHub or Discord avatar, or for a Discord account without one, a
 * little disc of dots in one of the area colours, picked from their id so it stays the same.
 */

import { domains } from '@/data/domains';

const COLORS = Object.values(domains).map((domain) => domain.color);

function hash(text: string) {
  let value = 2166136261;
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return value >>> 0;
}

// Dots on a hexagonal grid, cut to a circle: the same stipple as the drawing on the home page.
const DOTS = (() => {
  const dots: [number, number][] = [];
  for (let row = -4; row <= 4; row++) {
    for (let col = -4; col <= 4; col++) {
      const x = 12 + (col + (row % 2 ? 0.5 : 0)) * 2.6;
      const y = 12 + row * 2.25;
      if ((x - 12) ** 2 + (y - 12) ** 2 <= 10.2 ** 2) dots.push([x, y]);
    }
  }
  return dots;
})();

export function Avatar({ id, src, size = 22 }: { id: string; src: string | null; size?: number }) {
  if (src) {
    return <img src={src} alt="" width={size} height={size} className="flex-none rounded-full ring-1 ring-line" loading="lazy" />;
  }
  const seed = hash(id);
  const color = COLORS[seed % COLORS.length];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="flex-none">
      {DOTS.map(([x, y], index) => (
        // Some dots dropped, by the seed, so two people of the same colour still look different.
        <circle key={index} cx={x} cy={y} r={(seed >> index % 24) & 1 && index % 3 ? 0.55 : 0.95} fill={color} />
      ))}
    </svg>
  );
}
