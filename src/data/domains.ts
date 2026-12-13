/**
 * The areas of work. `DOMAIN_IDS` is the order they are listed in on the home
 * page (strongest public work first); `STACK_ORDER` is the order of the
 * drawing, top slab first. Every project and post belongs to exactly one.
 */
export const DOMAIN_IDS = ['networking', 'compilers', 'security', 'games', 'docs', 'os', 'embedded', 'automation', 'ai'] as const;
export type DomainId = (typeof DOMAIN_IDS)[number];

export const STACK_ORDER: DomainId[] = ['docs', 'ai', 'automation', 'games', 'security', 'networking', 'compilers', 'os', 'embedded'];

/** Colours run from pale gold at the top of the drawing down to indigo at the bottom. */
export const domains: Record<DomainId, { id: DomainId; name: string; short: string; color: string }> = {
  docs: { id: 'docs', name: 'Documentation', short: 'Documentation', color: '#f5d679' },
  ai: { id: 'ai', name: 'AI', short: 'AI', color: '#f3bb4c' },
  automation: { id: 'automation', name: 'Automation', short: 'Automation', color: '#f19a38' },
  games: { id: 'games', name: 'Games & modding', short: 'Games & modding', color: '#ec773d' },
  security: { id: 'security', name: 'Security & reverse engineering', short: 'Security', color: '#e2574f' },
  networking: { id: 'networking', name: 'Networking', short: 'Networking', color: '#cc4273' },
  // The id says compilers, but this covers interpreters, VMs and custom languages too.
  compilers: { id: 'compilers', name: 'Languages & runtimes', short: 'Languages & runtimes', color: '#a03e95' },
  os: { id: 'os', name: 'Operating systems', short: 'Operating systems', color: '#6946a9' },
  embedded: { id: 'embedded', name: 'Embedded', short: 'Embedded', color: '#3c3f96' },
};
