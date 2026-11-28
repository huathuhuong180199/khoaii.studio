/**
 * Build-time: turns every product photo into optimized WebP + srcset, and returns
 * plain JSON the browser can use for the modal gallery (Epic 5).
 *
 * Side benefit: every photo listed in product.json is processed here, so a missing or
 * misspelled photo makes `astro build` fail with "ImageNotFound".
 */
import { getImage } from 'astro:assets';
import { formatPrice } from './formatPrice';
import type { Product } from './products';

export interface GalleryImage {
  src: string;
  srcset: string;
  width: number;
  height: number;
  alt: string;
  /** Price shown while this photo is active (photo price, or the product price). */
  priceText: string;
  /** Optional variant name shown under the price, e.g. "Mẫu váy ren". */
  label?: string;
}

export interface ClientProduct {
  slug: string;
  name: string;
  price: number;
  priceText: string;
  category: string;
  description: string;
  images: GalleryImage[];
  thumbs: string[];
}

export async function toClientProducts(products: Product[]): Promise<ClientProduct[]> {
  return Promise.all(
    products.map(async (p) => {
      const images = await Promise.all(
        p.photos.map(async ({ image, price, label }, i) => {
          const large = await getImage({ src: image, widths: [480, 800, 1200], format: 'webp' });
          return {
            src: large.src,
            srcset: large.srcSet.attribute,
            width: image.width,
            height: image.height,
            alt: `${p.name}${label ? ` – ${label}` : ''} – ảnh ${i + 1}/${p.photos.length}`,
            priceText: formatPrice(price ?? p.price),
            ...(label ? { label } : {}),
          };
        }),
      );
      const thumbs = await Promise.all(
        p.images.map(async (img) => (await getImage({ src: img, width: 160, format: 'webp' })).src),
      );
      return {
        slug: p.slug,
        name: p.name,
        price: p.price,
        priceText: formatPrice(p.price),
        category: p.category,
        description: p.description,
        images,
        thumbs,
      };
    }),
  );
}
