/**
 * The areas of work. `DOMAIN_IDS` is the order they are listed in on the home
 * page (strongest public work first); `SPECTRUM_ORDER` is the order their colours
 * run in, pale gold to indigo. Every project and post belongs to exactly one.
 */
export const DOMAIN_IDS = ['networking', 'compilers', 'security', 'games', 'docs', 'os', 'embedded', 'automation', 'ai'] as const;
export type DomainId = (typeof DOMAIN_IDS)[number];

export const SPECTRUM_ORDER: DomainId[] = ['docs', 'ai', 'automation', 'games', 'security', 'networking', 'compilers', 'os', 'embedded'];

/**
 * Colours run from pale gold to indigo: the order they cross the top of the home page in. The two
 * palest wash out on the light page and the two darkest all but vanish on the dark one: `onLight`
 * and `onDark` are what they are deepened and lifted to there. Keep all of it in step with the
 * `[data-domain]` rules in global.css.
 */
export const domains: Record<DomainId, { id: DomainId; name: string; short: string; color: string; onLight?: string; onDark?: string }> = {
  docs: { id: 'docs', name: 'Documentation', short: 'Documentation', color: '#f5d679', onLight: '#e8c35a' },
  ai: { id: 'ai', name: 'AI', short: 'AI', color: '#f3bb4c', onLight: '#ecb043' },
  automation: { id: 'automation', name: 'Automation', short: 'Automation', color: '#f19a38' },
  games: { id: 'games', name: 'Games & modding', short: 'Games & modding', color: '#ec773d' },
  // The id says security, but most of what is filed here is taking formats and programs apart.
  security: { id: 'security', name: 'Reverse engineering & security', short: 'Reverse engineering', color: '#e2574f' },
  networking: { id: 'networking', name: 'Networking', short: 'Networking', color: '#cc4273' },
  // The id says compilers, but this covers interpreters, VMs and custom languages too.
  compilers: { id: 'compilers', name: 'Languages & runtimes', short: 'Languages & runtimes', color: '#a03e95' },
  os: { id: 'os', name: 'Operating systems', short: 'Operating systems', color: '#6946a9', onDark: '#8466c9' },
  embedded: { id: 'embedded', name: 'Embedded', short: 'Embedded', color: '#3c3f96', onDark: '#6c70cf' },
};

/** An area's colour as it is drawn on the light page or on the dark one. */
export const areaColor = (id: DomainId, tone: 'light' | 'dark') => (tone === 'light' ? domains[id].onLight : domains[id].onDark) ?? domains[id].color;
