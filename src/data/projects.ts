import type { DomainId } from './domains';

export interface Project {
  /** GitHub `owner/name`. */
  repo: string;
  name: string;
  blurb: string;
  domain: DomainId;
  language?: 'Rust' | 'C++' | 'C' | 'Go' | 'TypeScript';
  /** Star count at the time of writing; refreshed from the GitHub API at build time. */
  stars: number;
}

export const repoUrl = (repo: string) => `https://github.com/${repo}`;

/** Listed in this order within each area. */
export const projects: Project[] = [
  {
    repo: 'bedrock-crustaceans/bedrock-rs',
    name: 'bedrock-rs',
    blurb: 'The Bedrock protocol & a library around it, in Rust.',
    domain: 'networking',
    language: 'Rust',
    stars: 193,
  },
  {
    repo: 'bedrock-crustaceans/chorus',
    name: 'chorus',
    blurb: 'A game server in Rust, on bedrock-rs & Bevy ECS.',
    domain: 'networking',
    language: 'Rust',
    stars: 91,
  },
  {
    repo: 'bedrock-crustaceans/raknet',
    name: 'raknet',
    blurb: 'Sans-I/O RakNet in Rust, with tokio & Bevy support.',
    domain: 'networking',
    language: 'Rust',
    stars: 8,
  },
  {
    repo: 'bedrock-crustaceans/nethernet',
    name: 'nethernet',
    blurb: 'Sans-I/O NetherNet in Rust, with tokio & Bevy support.',
    domain: 'networking',
    language: 'Rust',
    stars: 15,
  },
  {
    repo: 'bedrock-crustaceans/molang',
    name: 'molang',
    blurb: 'A compiler & bytecode VM for Molang, in Rust.',
    domain: 'compilers',
    language: 'Rust',
    stars: 1,
  },
  {
    repo: 'theaddonn/basalt',
    name: 'basalt',
    blurb: 'An add-on compiler. A C++ rewrite of Regolith.',
    domain: 'compilers',
    language: 'C++',
    stars: 0,
  },
  {
    repo: 'ink0rr/rgl',
    name: 'rgl',
    blurb: 'A fast, efficient add-on compiler in Rust.',
    domain: 'compilers',
    language: 'Rust',
    stars: 24,
  },
  {
    repo: 'Bedrock-OSS/regolith',
    name: 'Regolith',
    blurb: 'An add-on compiler pipeline, written in Go.',
    domain: 'compilers',
    language: 'Go',
    stars: 109,
  },
  {
    repo: 'quickjs-ng/quickjs',
    name: 'quickjs-ng',
    blurb: 'A small, embeddable JavaScript engine.',
    domain: 'compilers',
    language: 'C',
    stars: 4295,
  },
  {
    repo: 'bedrock-crustaceans/brarchive',
    name: 'brarchive',
    blurb: 'Reads & writes Bedrock Archives, in Rust.',
    domain: 'security',
    language: 'Rust',
    stars: 37,
  },
  {
    repo: 'skypjack/entt',
    name: 'EnTT',
    blurb: 'A fast entity component system for modern C++.',
    domain: 'games',
    language: 'C++',
    stars: 13323,
  },
  {
    repo: 'EndstoneMC/endstone',
    name: 'Endstone',
    blurb: 'Bedrock server software with a Paper-like plugin API.',
    domain: 'games',
    language: 'C++',
    stars: 789,
  },
  {
    repo: 'FrederoxDev/Amethyst',
    name: 'Amethyst',
    blurb: 'Native C++ modding for the client side.',
    domain: 'games',
    language: 'C++',
    stars: 545,
  },
  {
    repo: 'theaddonn/Distant-Horizons-Bedrock',
    name: 'Distant Horizons',
    blurb: 'A native port. Terrain far past the normal render distance.',
    domain: 'games',
    language: 'C++',
    stars: 3,
  },
  {
    repo: 'theaddonn/Do-A-Barrel-Roll-Bedrock',
    name: 'Do a Barrel Roll',
    blurb: 'Pitch, yaw & roll for elytra flight, on Windows & Android.',
    domain: 'games',
    language: 'C++',
    stars: 4,
  },
  {
    repo: 'theaddonn/WGE',
    name: 'WGE',
    blurb: 'World generation on the game’s scripting API.',
    domain: 'games',
    language: 'TypeScript',
    stars: 19,
  },
  {
    repo: 'theaddonn/Lever',
    name: 'Lever',
    blurb: 'Settings pages for native mods, in the game’s own settings.',
    domain: 'games',
    language: 'C++',
    stars: 1,
  },
  {
    repo: 'Bedrock-OSS/bedrock-wiki',
    name: 'bedrock-wiki',
    blurb: 'The community wiki for Bedrock add-ons.',
    domain: 'docs',
    stars: 315,
  },
  {
    repo: 'theaddonn/uefi-graphics2',
    name: 'uefi-graphics2',
    blurb: 'A UEFI display driver. Draws before an OS has booted.',
    domain: 'os',
    language: 'Rust',
    stars: 17,
  },
  {
    repo: 'theaddonn/MineFX',
    name: 'MineFX',
    blurb: 'A 3D isometric renderer that runs on a Casio calculator.',
    domain: 'embedded',
    language: 'C++',
    stars: 9,
  },
  {
    repo: 'bedrock-crustaceans/violinrs',
    name: 'violinrs',
    blurb: 'Generates add-ons from Rust, not JSON. No longer developed.',
    domain: 'automation',
    language: 'Rust',
    stars: 31,
  },
  {
    repo: 'theaddonn/discord-webhook2',
    name: 'discord-webhook2',
    blurb: 'Discord webhooks for Rust.',
    domain: 'automation',
    language: 'Rust',
    stars: 12,
  },
  {
    repo: 'theaddonn/ollama-be',
    name: 'ollama-be',
    blurb: 'Hooks local language models up to a running game.',
    domain: 'ai',
    language: 'TypeScript',
    stars: 7,
  },
];
