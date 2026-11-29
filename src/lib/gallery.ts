/**
 * Build-time: turns every product photo into optimized WebP + srcset, and returns
 * plain JSON the browser can use for the modal gallery (Epic 5). Videos are passed
 * through as their bundled URL.
 *
 * Side benefit: every photo listed in product.json is processed here, so a missing or
 * misspelled photo makes `astro build` fail with "ImageNotFound".
 */
import { getImage } from 'astro:assets';
import { formatPriceRange } from './formatPrice';
import type { Product } from './products';

interface GalleryItemBase {
  /**
   * Stable id for share links (`#p/<slug>/<id>`): the file name without extension,
   * e.g. "17" for 17.jpg — so links keep pointing at the same photo if the order changes.
   */
  id: string;
  alt: string;
  /** Price shown while this item is active (photo price, or the product price). */
  priceText: string;
  /** Optional variant name shown under the price, e.g. "Mẫu váy ren". */
  label?: string;
}

export interface GalleryImage extends GalleryItemBase {
  kind: 'photo';
  src: string;
  srcset: string;
  width: number;
  height: number;
  /** Small WebP for the thumbnail strip. */
  thumb: string;
}

export interface GalleryVideo extends GalleryItemBase {
  kind: 'video';
  src: string;
}

export type GalleryItem = GalleryImage | GalleryVideo;

export interface ClientProduct {
  slug: string;
  name: string;
  price: number;
  priceText: string;
  category: string;
  description: string;
  images: GalleryItem[];
}

/**
 * "17.jpg" → "17". Works on dev URLs ("/@fs/…/17.jpg?origWidth=…") and built ones
 * ("/_astro/17.Ab3dEf.jpg"), since the file name is always the first dotted part.
 */
function fileStem(url: string): string {
  const file = url.split('?')[0]?.split('/').pop() ?? '';
  return decodeURIComponent(file.split('.')[0] ?? '');
}

/** One id per gallery item, unique within the product (falls back to the position). */
function mediaIds(urls: string[]): string[] {
  const seen = new Set<string>();
  return urls.map((url, i) => {
    let id = fileStem(url) || String(i + 1);
    if (seen.has(id)) id = `${id}-${i + 1}`;
    seen.add(id);
    return id;
  });
}

export async function toClientProducts(products: Product[]): Promise<ClientProduct[]> {
  return Promise.all(
    products.map(async (p) => {
      const total = p.media.length;
      const ids = mediaIds(p.media.map((m) => (m.kind === 'video' ? m.src : m.image.src)));
      const images = await Promise.all(
        p.media.map(async (m, i): Promise<GalleryItem> => {
          const id = ids[i]!;
          if (m.kind === 'video') {
            return {
              id,
              kind: 'video',
              src: m.src,
              alt: `${p.name} – video ${i + 1}/${total}`,
              priceText: formatPriceRange(p.basePrice),
            };
          }
          const { image, price, label } = m;
          const [large, thumb] = await Promise.all([
            getImage({ src: image, widths: [480, 800, 1200], format: 'webp' }),
            getImage({ src: image, width: 160, format: 'webp' }),
          ]);
          return {
            id,
            kind: 'photo',
            src: large.src,
            srcset: large.srcSet.attribute,
            width: image.width,
            height: image.height,
            thumb: thumb.src,
            alt: `${p.name}${label ? ` – ${label}` : ''} – ảnh ${i + 1}/${total}`,
            priceText: formatPriceRange(price ?? p.basePrice),
            ...(label ? { label } : {}),
          };
        }),
      );
      return {
        slug: p.slug,
        name: p.name,
        price: p.price,
        priceText: formatPriceRange(p.basePrice),
        category: p.category,
        description: p.description,
        images,
      };
    }),
  );
}
