import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Products — one folder per product:
 *
 *   src/content/products/<slug>/product.json
 *   src/content/products/<slug>/1.jpg, 2.jpg, …
 *
 * The folder name is the product's slug (used in the share link `#p/<slug>`).
 * Everything is validated at build time: a missing field, a wrong type or a
 * missing photo file makes `npm run build` / `npm run dev` fail with a clear error.
 */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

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
      price: z
        .number()
        .int('price must be a whole number of VND, e.g. 450000')
        .positive('price must be greater than 0'),
      category: z.string().trim().min(1, 'category is required'),
      description: z.string().trim().min(1, 'description is required'),
      /**
       * Paths relative to product.json. The first photo is the cover. Each entry is either
       *   "./01.jpg"                                         → uses the product price
       *   { "src": "./05.jpg", "price": 150000, "label": "Mẫu váy ren" }
       *                                                      → this photo shows its own price
       *                                                        (and optional label) in the popup
       */
      images: z
        .array(
          z.union([
            z.object({
              src: image(),
              price: z
                .number()
                .int('photo price must be a whole number of VND, e.g. 150000')
                .positive('photo price must be greater than 0')
                .optional(),
              label: z.string().trim().min(1).optional(),
            }),
            image(),
          ]),
        )
        .min(1, 'at least one photo is required'),
      /** Lower number = shown first in the default sort. Products without it go last. */
      order: z.number().int().optional(),
      featured: z.boolean().default(false),
    }),
});

export const collections = { products };
