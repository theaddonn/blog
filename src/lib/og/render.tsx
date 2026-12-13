/**
 * Renders a share card to PNG: sharp crops the hero (or draws the dotted placeholder), satori lays out the card
 * as SVG around it, and sharp turns that into pixels. Runs at build time (and on request in dev).
 */

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import satori from 'satori';
import sharp from 'sharp';
import { stippleSvg } from '@/lib/stipple';
import { CARD, CardLayout, PHOTO, type Card } from './CardLayout';

// satori reads woff or ttf, not the variable woff2 the site loads, hence the static font files.
const FONTS = [
  { name: 'Hanken Grotesk', weight: 400, file: '@fontsource/hanken-grotesk/files/hanken-grotesk-latin-400-normal.woff' },
  { name: 'Hanken Grotesk', weight: 600, file: '@fontsource/hanken-grotesk/files/hanken-grotesk-latin-600-normal.woff' },
  { name: 'IBM Plex Mono', weight: 400, file: '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff' },
] as const;

const AVATAR = 'src/assets/avatar.jpg';

let assets: Promise<{ fonts: Parameters<typeof satori>[1]['fonts']; avatar: string }> | undefined;

// Paths are from the project root: the build bundles this file elsewhere, so import.meta.url won't do.
const fromRoot = (path: string) => readFile(join(process.cwd(), path));

function loadAssets() {
  assets ??= (async () => {
    const fonts = await Promise.all(
      FONTS.map(async ({ name, weight, file }) => ({ name, weight, style: 'normal' as const, data: await fromRoot(join('node_modules', file)) })),
    );
    const avatarPng = await sharp(await fromRoot(AVATAR)).resize(88, 88).png().toBuffer();
    return { fonts, avatar: `data:image/png;base64,${avatarPng.toString('base64')}` };
  })();
  return assets;
}

export async function renderCard(card: Card): Promise<Buffer> {
  const { fonts, avatar } = await loadAssets();
  const photo = card.photo ? await cropPhoto(card.photo) : await drawStipple(card.stipple);
  const svg = await satori(<CardLayout card={card} avatar={avatar} photo={photo} />, { ...CARD, fonts });
  return sharp(Buffer.from(svg)).png().toBuffer();
}

/** The dotted placeholder, drawn to the photo frame on its tint; dots about as big as on the site at embed size. */
async function drawStipple({ seed, color }: Card['stipple']): Promise<string> {
  const svg = stippleSvg(seed, { width: PHOTO.width, height: PHOTO.height, color, scale: 3.5 });
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return `data:image/png;base64,${png.toString('base64')}`;
}

/** The hero cut to the photo frame, like CSS object-fit: cover with its object-position (percentages only). */
async function cropPhoto({ path, position }: NonNullable<Card['photo']>): Promise<string> {
  const [x = 0.5, y = 0.5] = position.split(/\s+/).map((part) => parseFloat(part) / 100);
  const { width = 1, height = 1 } = await sharp(path).metadata();
  const scale = Math.max(PHOTO.width / width, PHOTO.height / height);
  const [scaledWidth, scaledHeight] = [Math.round(width * scale), Math.round(height * scale)];
  const jpeg = await sharp(path)
    .resize(scaledWidth, scaledHeight)
    .extract({
      left: Math.round((scaledWidth - PHOTO.width) * x),
      top: Math.round((scaledHeight - PHOTO.height) * y),
      width: PHOTO.width,
      height: PHOTO.height,
    })
    .jpeg({ quality: 90 })
    .toBuffer();
  return `data:image/jpeg;base64,${jpeg.toString('base64')}`;
}
