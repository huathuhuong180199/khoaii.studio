/**
 * Build-time access to the products collection. Use in .astro files only.
 */
import type { ImageMetadata } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';
import { getPriceRange, sortProducts, type PriceRange } from './catalog';

export type ProductEntry = CollectionEntry<'products'>;

export interface Photo {
  image: ImageMetadata;
  /** Own price for this photo's variant; falls back to the product price. */
  price?: number;
  label?: string;
}

export type Product = Omit<ProductEntry['data'], 'images'> & {
  slug: string;
  /** Plain image list (cover = images[0]). */
  images: ImageMetadata[];
  /** Same photos with optional per-photo price/label. */
  photos: Photo[];
  /** Lowest/highest price across the product and its photos. */
  priceRange: PriceRange;
};

type RawPhoto = ProductEntry['data']['images'][number];

/** A raw entry is either ImageMetadata (string in JSON) or { src, price?, label? }. */
function toPhoto(raw: RawPhoto): Photo {
  if ('format' in raw) return { image: raw }; // ImageMetadata
  return { image: raw.src, price: raw.price, label: raw.label };
}

/** All products, in default (curated) order. */
export async function getProducts(): Promise<Product[]> {
  const entries = await getCollection('products');
  const products = entries.map((entry) => {
    const photos = entry.data.images.map(toPhoto);
    return {
      ...entry.data,
      slug: entry.id,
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
