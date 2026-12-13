import type { APIRoute, GetStaticPaths } from 'astro';
import sharp from 'sharp';
import { COVER_SHAPES, coverSvg, type CoverShape, type CoverSubject } from '@/lib/cover';
import { getWriting } from '@/lib/site';

/**
 * Every post's generated cover (see src/lib/cover.ts), in each shape, width and theme, at
 * `coverUrl`. See-through, so the page's tint shows behind the dots.
 */
export const getStaticPaths = (async () => {
  const writing = await getWriting();
  return writing.flatMap((entry) =>
    (['light', 'dark'] as const).flatMap((theme) =>
      (Object.keys(COVER_SHAPES) as CoverShape[]).flatMap((shape) =>
        COVER_SHAPES[shape].widths.map((width) => ({
          params: { cover: `${entry.id}/${theme}-${shape}-${width}` },
          props: {
            subject: { post: entry.id, area: entry.data.domain } satisfies CoverSubject,
            dark: theme === 'dark',
            width,
            height: Math.round(width / COVER_SHAPES[shape].ratio),
          },
        })),
      ),
    ),
  );
}) satisfies GetStaticPaths;

type Props = { subject: CoverSubject; dark: boolean; width: number; height: number };

export const GET: APIRoute<Props> = async ({ props: { subject, dark, width, height } }) => {
  const webp = await sharp(Buffer.from(coverSvg(subject, { width, height, dark })))
    .webp({ quality: 82, alphaQuality: 90 })
    .toBuffer();
  return new Response(new Uint8Array(webp), { headers: { 'Content-Type': 'image/webp' } });
};
