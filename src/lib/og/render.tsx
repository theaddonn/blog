/**
 * Renders a share card to PNG: sharp crops the hero or draws the dots, satori lays out the card as
 * SVG around it, and sharp turns that into pixels. Runs at build time (and on request in dev).
 */

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import satori from 'satori';
import sharp from 'sharp';
import { areaColor, type DomainId } from '@/data/domains';
import { MAX_R, ROW, STEP, type Tone } from '@/lib/halftone';
import { CUT, lattice, swell, type Frame } from '@/lib/poster';
import { stippleSvg, tint } from '@/lib/stipple';
import { CARD, CardLayout, PICTURE, TONES, toneOf, type Card, type Variant } from './CardLayout';

// satori reads woff or ttf, not the variable woff2 the site loads, hence the static font file.
const FONTS = [{ name: 'Hanken Grotesk', weight: 600, file: '@fontsource/hanken-grotesk/files/hanken-grotesk-latin-600-normal.woff' }] as const;

let fonts: Promise<Parameters<typeof satori>[1]['fonts']> | undefined;

// Paths are from the project root: the build bundles this file elsewhere, so import.meta.url won't do.
const fromRoot = (path: string) => readFile(join(process.cwd(), path));

function loadFonts() {
  fonts ??= Promise.all(FONTS.map(async ({ name, weight, file }) => ({ name, weight, style: 'normal' as const, data: await fromRoot(join('node_modules', file)) })));
  return fonts;
}

export async function renderCard(card: Card, variant: Variant): Promise<Buffer> {
  const tone = toneOf(variant);
  const picture = card.photo ? await cropPhoto(card.photo) : card.area ? await drawAreaDots(card.seed ?? card.title, card.area, tone) : await drawEveryColour(tone);
  const svg = await satori(<CardLayout card={card} variant={variant} picture={picture} framed={Boolean(card.photo || card.area)} />, { ...CARD, fonts: await loadFonts() });
  return sharp(Buffer.from(svg)).png().toBuffer();
}

const asPng = async (svg: string) => `data:image/png;base64,${(await sharp(Buffer.from(svg)).png().toBuffer()).toString('base64')}`;

/**
 * A post's dots, as on the site where it has no picture: the same pattern (from its id), in its
 * area's colour, on the tile the site puts them on in each theme.
 */
function drawAreaDots(seed: string, area: DomainId, tone: Tone): Promise<string> {
  const color = areaColor(area, tone);
  return asPng(
    stippleSvg(seed, {
      ...PICTURE,
      color,
      scale: 3.5,
      ...(tone === 'dark' ? { background: TONES.dark.sunken, opacity: 0.7 } : { background: tint(color) }),
    }),
  );
}

/** The dots in every area colour, pale gold to indigo, like the top of the home page: for pages that aren't posts. */
function drawEveryColour(tone: Tone): Promise<string> {
  const [across, rows] = [17, 17];
  const frame: Frame = { across, rows, width: (across - 1) * STEP + 2 * MAX_R, height: (rows - 1) * ROW + 2 * MAX_R, phase: { band: 0.2, cross: 2 }, calm: [] };
  const circles = lattice(frame).flatMap((spot) => {
    const size = Math.min(1, swell(frame, spot));
    return size > CUT ? [`<circle cx="${spot.x}" cy="${spot.y}" r="${(size * MAX_R).toFixed(2)}" fill="${spot.color[tone]}"/>`] : [];
  });
  // As wide as the picture's box and centred in its height; a little taken down on the dark card, as on the dark page.
  const height = (PICTURE.width * frame.height) / frame.width;
  return asPng(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${PICTURE.width}" height="${PICTURE.height}" viewBox="0 ${-((PICTURE.height - height) / 2) * (frame.width / PICTURE.width)} ${frame.width} ${(PICTURE.height * frame.width) / PICTURE.width}"><g opacity="${tone === 'dark' ? 0.85 : 1}">${circles.join('')}</g></svg>`,
  );
}

/** The hero cut to the picture's box, like CSS object-fit: cover with its object-position (percentages only). */
async function cropPhoto({ path, position }: NonNullable<Card['photo']>): Promise<string> {
  const [x = 0.5, y = 0.5] = position.split(/\s+/).map((part) => parseFloat(part) / 100);
  const { width = 1, height = 1 } = await sharp(path).metadata();
  const scale = Math.max(PICTURE.width / width, PICTURE.height / height);
  const [scaledWidth, scaledHeight] = [Math.round(width * scale), Math.round(height * scale)];
  const jpeg = await sharp(path)
    .resize(scaledWidth, scaledHeight)
    .extract({
      left: Math.round((scaledWidth - PICTURE.width) * x),
      top: Math.round((scaledHeight - PICTURE.height) * y),
      width: PICTURE.width,
      height: PICTURE.height,
    })
    .jpeg({ quality: 90 })
    .toBuffer();
  return `data:image/jpeg;base64,${jpeg.toString('base64')}`;
}
