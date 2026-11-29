import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { parsePrice } from './lib/price';

/**
 * Products — one folder per product:
 *
 *   src/content/products/<slug>/product.json
 *   src/content/products/<slug>/01.jpg, 02.jpg, … (and optional videos 10.mp4, …)
 *
 * The folder name is the product's slug (used in the share link `#p/<slug>`).
 * Everything is validated at build time: a missing field, a wrong type or a
 * missing photo file makes `npm run build` / `npm run dev` fail with a clear error.
 */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Gallery entries with these extensions are videos (01.mp4 …), everything else is a photo. */
export const VIDEO_PATTERN = /^\.\/[^/]+\.(mp4|webm|mov)$/i;

/** A price: 120000 or "155000-175000" → { min, max } (see src/lib/price.ts). */
const priceSchema = z.union([z.number(), z.string()]).transform((value, ctx) => {
  const result = parsePrice(value);
  if (typeof result === 'string') {
    ctx.addIssue({ code: 'custom', message: result });
    return z.NEVER;
  }
  return result;
});

const products = defineCollection({
  loader: glob({
    base: './src/content/products',
    pattern: '*/product.json',
    generateId: ({ entry }) => {
      const slug = entry.split('/')[0] ?? '';
      if (!SLUG_PATTERN.test(slug)) {
        throw new Error(
          `Invalid product folder name "${slug}". Use lowercase a–z, 0–9 and dashes only, ` +
            `without Vietnamese accents (e.g. "tui-coi-dan-tay").`,
        );
      }
      return slug;
    },
  }),
  schema: ({ image }) =>
    z.object({
      name: z.string().trim().min(1, 'name is required'),
      /** 120000, or a range "155000-175000" (shown as "155.000 – 175.000 ₫"). */
      price: priceSchema,
      category: z.string().trim().min(1, 'category is required'),
      description: z.string().trim().min(1, 'description is required'),
      /**
       * Paths relative to product.json. The first photo is the cover. Each entry is either
       *   "./01.jpg"                                         → uses the product price
       *   { "src": "./05.jpg", "price": 150000, "label": "Mẫu váy ren" }
       *   { "src": "./06.jpg", "price": "155000-175000" }   (ranges work here too)
       *                                                      → this photo shows its own price
       *                                                        (and optional label) in the popup
       */
      images: z
        .array(
          z.union([
            // "./12.mp4" → a video, played in the popup gallery (never used as the cover)
            z.string().regex(VIDEO_PATTERN),
            z.object({
              src: image(),
              price: priceSchema.optional(),
              label: z.string().trim().min(1).optional(),
            }),
            image(),
          ]),
        )
        .min(1, 'at least one photo is required')
        .refine((list) => typeof list[0] !== 'string' || !VIDEO_PATTERN.test(list[0]), {
          message: 'the first entry is the cover and must be a photo, not a video',
        }),
      /** Lower number = shown first in the default sort. Products without it go last. */
      order: z.number().int().optional(),
      featured: z.boolean().default(false),
    }),
});

export const collections = { products };
