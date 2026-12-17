/** How numbers, times and names are written on the stats page. All of it returns plain strings. */

const whole = new Intl.NumberFormat('en');
const tenths = new Intl.NumberFormat('en', { maximumFractionDigits: 1 });

/** 12345 → "12,345". */
export const num = (n: number) => whole.format(Math.round(n));

/** 2.4, with at most one decimal. */
export const dec = (n: number) => tenths.format(n);

/** Part of a whole as a percentage. Small shares keep a decimal, so 0.4% doesn't read as nothing. */
export function pct(part: number, total: number): string {
  if (!total) return '0%';
  const value = (part / total) * 100;
  if (value > 0 && value < 10) return `${tenths.format(value)}%`;
  return `${Math.round(value)}%`;
}

/** Seconds as "2 m 56 s", "45 s" or "3 h 12 m". */
export function duration(seconds: number): string {
  const s = Math.round(seconds);
  if (s < 60) return `${s} s`;
  if (s < 3600) {
    const rest = s % 60;
    return rest ? `${Math.floor(s / 60)} m ${rest} s` : `${s / 60} m`;
  }
  const minutes = Math.round((s % 3600) / 60);
  return `${Math.floor(s / 3600)} h${minutes ? ` ${minutes} m` : ''}`;
}

/** 2026-12-12, the way dates are written everywhere on the site, in the viewer's own day. */
export function localDate(at: number): string {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** 14:05 in the viewer's time. */
export function localTime(at: number): string {
  const d = new Date(at);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** A UTC day ("2026-11-18") with its weekday, for the chart's readout. */
export function dayLabel(day: string): string {
  const weekday = new Date(`${day}T12:00:00Z`).toLocaleDateString('en', { weekday: 'short', timeZone: 'UTC' }).toLowerCase();
  return `${weekday} ${day}`;
}

let regions: Intl.DisplayNames | undefined;
let tongues: Intl.DisplayNames | undefined;

/** "DE" → "Germany". The code stays beside it on the page, so a wrong guess is visible. */
export function countryName(code: string): string {
  if (!/^[A-Z]{2}$/.test(code)) return code;
  try {
    regions ??= new Intl.DisplayNames(['en'], { type: 'region' });
    return regions.of(code) ?? code;
  } catch {
    return code;
  }
}

/** "pl" → "Polish". */
export function languageName(code: string): string {
  try {
    tongues ??= new Intl.DisplayNames(['en'], { type: 'language' });
    return tongues.of(code) ?? code;
  } catch {
    return code;
  }
}
