/**
 * Pure catalog logic: sort, filter, categories.
 * No Astro imports here, so it runs both at build time and in the browser (Epic 4).
 */
import { normalizeVi } from './normalizeVi';

export interface CatalogItem {
  name: string;
  price: number;
  category: string;
  description: string;
  order?: number;
}

export type SortMode = 'default' | 'price-asc' | 'price-desc';

export interface PriceRange {
  min: number;
  max: number;
  /** true when at least one photo variant has a different price than the others */
  varies: boolean;
}

type PriceInput = number | { min: number; max: number };

/** Price range of a product: its base price plus any per-photo prices (each may be a range). */
export function getPriceRange(
  basePrice: PriceInput,
  photoPrices: readonly (PriceInput | undefined)[] = [],
): PriceRange {
  const all = [basePrice, ...photoPrices.filter((p): p is PriceInput => p !== undefined)].map(
    (p) => (typeof p === 'number' ? { min: p, max: p } : p),
  );
  const min = Math.min(...all.map((p) => p.min));
  const max = Math.max(...all.map((p) => p.max));
  return { min, max, varies: min !== max };
}

export const ALL_CATEGORIES = 'all';

const byName = (a: CatalogItem, b: CatalogItem) => a.name.localeCompare(b.name, 'vi');

/** Returns a new sorted array; never mutates the input. */
export function sortProducts<T extends CatalogItem>(items: readonly T[], mode: SortMode): T[] {
  const copy = [...items];
  switch (mode) {
    case 'price-asc':
      return copy.sort((a, b) => a.price - b.price || byName(a, b));
    case 'price-desc':
      return copy.sort((a, b) => b.price - a.price || byName(a, b));
    default:
      // curated `order` first (ascending); items without `order` go last, by name
      return copy.sort(
        (a, b) =>
          (a.order ?? Number.POSITIVE_INFINITY) - (b.order ?? Number.POSITIVE_INFINITY) ||
          byName(a, b),
      );
  }
}

/** Unique categories, alphabetical (Vietnamese collation), with product counts. */
export function getCategories(items: readonly CatalogItem[]): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name, 'vi'));
}

/**
 * True if every word of the query appears in the product's name or description,
 * ignoring accents and case. "tui coi" matches "Túi cói đan tay". Empty query matches all.
 */
export function matchesQuery(item: CatalogItem, query: string): boolean {
  const words = normalizeVi(query).split(' ').filter(Boolean);
  if (words.length === 0) return true;
  const haystack = normalizeVi(`${item.name} ${item.description}`);
  return words.every((w) => haystack.includes(w));
}

export interface CatalogQuery {
  category?: string;
  query?: string;
  sort?: SortMode;
}

/** Category AND search AND sort, combined (FR-6.2). */
export function queryCatalog<T extends CatalogItem>(
  items: readonly T[],
  { category = ALL_CATEGORIES, query = '', sort = 'default' }: CatalogQuery = {},
): T[] {
  const filtered = items.filter(
    (item) =>
      (category === ALL_CATEGORIES || item.category === category) && matchesQuery(item, query),
  );
  return sortProducts(filtered, sort);
}
