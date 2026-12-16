import { defineCollection, reference } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
import { DOMAIN_IDS } from './data/domains';

const writing = defineCollection({
  // A leading underscore keeps a file out of the collection, for partials and half-written things.
  // The figure kit's gallery is for the dev server only: a build leaves it out entirely, so its
  // pictures, its video and the kit's whole code never reach the published site.
  loader: glob({ pattern: ['**/*.{md,mdx}', '!**/_*', ...(import.meta.env.DEV ? [] : ['!figure-kit/**'])], base: './src/content/writing' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      /** One or two sentences, shown in lists and at the top of the post. */
      description: z.string(),
      date: z.coerce.date(),
      updated: z.coerce.date().optional(),
      /** post = long-form, note = a short finding, reference = documentation of a format or system. */
      kind: z.enum(['post', 'note', 'reference']).default('post'),
      /** The area of work it belongs to; sets the post's colour. */
      domain: z.enum(DOMAIN_IDS),
      tags: z.array(z.string()).default([]),
      /** Drafts show up in dev and are left out of the build. */
      draft: z.boolean().default(false),
      /** Where it was first published, if somewhere else. */
      source: z.object({ label: z.string(), url: z.url() }).optional(),
      /** The software version the findings were checked against. A record for the author; not shown on the page. */
      testedOn: z.string().optional(),
      /** The post this one adds to, for short follow-ups. Both link to each other. */
      extends: reference('writing').optional(),
      /** A picture from the work, shown at the top of the post and on its share card. */
      hero: z
        .object({
          image: image(),
          alt: z.string(),
          /** Where the picture was first posted; the hero links there. */
          href: z.url().optional(),
          /** Which part to keep when it's cropped, as a CSS object-position. */
          position: z.string().default('50% 50%'),
          /** A tighter crop for the small picture in lists, when no position of the hero suits that box. */
          thumb: image().optional(),
        })
        .optional(),
    }),
});

export const collections = { writing };
