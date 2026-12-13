import { useEffect, useState } from 'react';

const STORAGE_KEY = 'search-recent';
const REMEMBERED = 5;

/**
 * Keys of the last few things opened from the menu, newest first. Kept in localStorage and re-read
 * each time the menu opens, since another tab may have added to it.
 */
export function useRecent(menuOpen: boolean): [recent: string[], remember: (key: string) => void] {
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    if (menuOpen) setRecent(readRecent());
  }, [menuOpen]);

  const remember = (key: string) => {
    const next = [key, ...recent.filter((known) => known !== key)].slice(0, REMEMBERED);
    setRecent(next);
    writeRecent(next);
  };

  return [recent, remember];
}

// Storage can throw (private browsing, blocked cookies); the menu just goes without.
function readRecent(): string[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(stored) ? stored.filter((key) => typeof key === 'string') : [];
  } catch {
    return [];
  }
}

function writeRecent(keys: string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(keys));
  } catch {
    // See above.
  }
}
