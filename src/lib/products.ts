/**
 * Build-time access to the products collection. Use in .astro files only.
 */
import type { ImageMetadata } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';
import { getPriceRange, sortProducts, type PriceRange } from './catalog';
import type { Price } from './price';

export type ProductEntry = CollectionEntry<'products'>;

export interface Photo {
  kind: 'photo';
  image: ImageMetadata;
  /** Own price (or range) for this photo's variant; falls back to the product price. */
  price?: Price;
  label?: string;
}

export interface Video {
  kind: 'video';
  /** Built URL of the video file (hashed, under the site base path). */
  src: string;
}

export type Media = Photo | Video;

export type Product = Omit<ProductEntry['data'], 'images' | 'price'> & {
  slug: string;
  /** Lowest product price in VND (used for sorting). */
  price: number;
  /** Product price as written in product.json: a single amount (min = max) or a range. */
  basePrice: Price;
  /** Plain photo list (cover = images[0]). Videos are not included. */
  images: ImageMetadata[];
  /** Photos (with optional per-photo price/label) only. */
  photos: Photo[];
  /** Photos and videos in product.json order — what the popup gallery shows. */
  media: Media[];
  /** Lowest/highest price across the product and its photos. */
  priceRange: PriceRange;
};

type RawMedia = ProductEntry['data']['images'][number];

/** Every video under src/content/products, bundled by Vite → { "/src/content/products/x/10.mp4": url } */
const VIDEO_URLS = import.meta.glob<string>(
  '/src/content/products/*/*.{mp4,webm,mov,MP4,WEBM,MOV}',
  {
    query: '?url',
    import: 'default',
    eager: true,
  },
);

/**
 * A raw entry is a video path ("./10.mp4"), ImageMetadata (photo path in JSON)
 * or { src, price?, label? }.
 */
function toMedia(raw: RawMedia, slug: string): Media {
  if (typeof raw === 'string') {
    const key = `/src/content/products/${slug}/${raw.replace(/^\.\//, '')}`;
    const src = VIDEO_URLS[key];
    if (!src) throw new Error(`Video "${raw}" listed in ${slug}/product.json was not found.`);
    return { kind: 'video', src };
  }
  if ('format' in raw) return { kind: 'photo', image: raw }; // ImageMetadata
  return { kind: 'photo', image: raw.src, price: raw.price, label: raw.label };
}

/** All products, in default (curated) order. */
export async function getProducts(): Promise<Product[]> {
  const entries = await getCollection('products');
  const products = entries.map((entry) => {
    const media = entry.data.images.map((raw) => toMedia(raw, entry.id));
    const photos = media.filter((m): m is Photo => m.kind === 'photo');
    return {
      ...entry.data,
      slug: entry.id,
      price: entry.data.price.min,
      basePrice: entry.data.price,
      media,
      photos,
      images: photos.map((p) => p.image),
      priceRange: getPriceRange(
        entry.data.price,
        photos.map((p) => p.price),
      ),
    };
  });
  return sortProducts(products, 'default');
}
