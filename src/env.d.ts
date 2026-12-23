interface Window {
  /** Switches between light and dark. Set by the inline theme script in src/layouts/Base.astro. */
  __toggleTheme: () => void;
}

declare namespace Astro {
  interface ClientDirectives {
    /** Hydrates when someone reaches for the search field (src/lib/search/client-wanted.ts). */
    'client:wanted'?: boolean;
  }
}
