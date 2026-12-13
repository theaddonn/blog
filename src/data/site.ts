export const site = {
  /** The person. */
  name: 'Lucy',
  /** The name the work goes out under; also the name of this site. */
  handle: 'theaddonn',
  /** The line under the name on the home page and its share card. */
  tagline: 'software engineer · compilers, networking, security',
  /** The short intro on the home page; the share card uses its first two sentences. */
  intro: 'Mostly Rust and TypeScript. Compilers, networking, security research, OS, embedded and game mods. I maintain community docs and write things up so I don’t forget them.',
  description: 'Lucy (theaddonn) is a software engineer. Projects & write-ups: networking, compilers, security & reverse engineering, graphics and more.',
  email: 'contact@theaddonn.dev',
  links: {
    github: 'https://github.com/theaddonn',
    x: 'https://x.com/theaddonn',
    discord: 'https://discordapp.com/users/806599193140396073',
  },
} as const;

/** Title and description of the pages that aren't posts, shared by the page and its share card. */
export const pages = {
  writing: {
    title: 'Writing',
    description: 'Posts, notes and reference docs: rendering, binary formats and other things I had to work out myself.',
  },
  about: { title: 'About', description: site.description },
  notFound: { title: 'Not found', description: site.description },
} as const;

/** Where else to find me, in the order they're listed everywhere. */
export const profiles = [
  { id: 'github', label: 'GitHub', url: site.links.github },
  { id: 'x', label: 'X', url: site.links.x },
  { id: 'discord', label: 'Discord', url: site.links.discord },
] as const;

export const nav = [
  { label: 'Work', path: '/' },
  { label: 'Writing', path: '/writing' },
  { label: 'About', path: '/about' },
] as const;
