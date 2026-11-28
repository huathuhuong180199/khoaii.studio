import { describe, expect, it } from 'vitest';
import {
  getPriceRange,
  getCategories,
  matchesQuery,
  queryCatalog,
  sortProducts,
  type CatalogItem,
} from './catalog';

const items: CatalogItem[] = [
  {
    name: 'Túi cói đan tay',
    price: 450000,
    category: 'Túi',
    description: 'Cói tự nhiên',
    order: 2,
  },
  { name: 'Vòng tay gỗ', price: 120000, category: 'Trang sức', description: 'Gỗ mộc', order: 1 },
  { name: 'Đèn mây tre', price: 890000, category: 'Trang trí', description: 'Mây tre đan' },
  { name: 'Ba lô cói', price: 450000, category: 'Túi', description: 'Đan thủ công' },
];
const names = (list: CatalogItem[]) => list.map((i) => i.name);

describe('sortProducts', () => {
  it('default: by `order` ascending, unordered items last by Vietnamese name', () => {
    expect(names(sortProducts(items, 'default'))).toEqual([
      'Vòng tay gỗ',
      'Túi cói đan tay',
      'Ba lô cói',
      'Đèn mây tre', // Vietnamese collation: Đ sorts after D, i.e. after B
    ]);
  });

  it('price-asc, ties broken by name', () => {
    expect(names(sortProducts(items, 'price-asc'))).toEqual([
      'Vòng tay gỗ',
      'Ba lô cói',
      'Túi cói đan tay',
      'Đèn mây tre',
    ]);
  });

  it('price-desc', () => {
    expect(sortProducts(items, 'price-desc').map((i) => i.price)).toEqual([
      890000, 450000, 450000, 120000,
    ]);
  });

  it('does not mutate the input', () => {
    const before = names(items);
    sortProducts(items, 'price-desc');
    expect(names(items)).toEqual(before);
  });
});

describe('getCategories', () => {
  it('returns unique categories with counts, alphabetical', () => {
    expect(getCategories(items)).toEqual([
      { name: 'Trang sức', count: 1 },
      { name: 'Trang trí', count: 1 },
      { name: 'Túi', count: 2 },
    ]);
  });
});

describe('matchesQuery', () => {
  it('matches without accents', () => {
    expect(matchesQuery(items[0]!, 'tui coi')).toBe(true);
    expect(matchesQuery(items[2]!, 'den')).toBe(true);
  });

  it('matches with accents and mixed case', () => {
    expect(matchesQuery(items[0]!, 'TÚI Cói')).toBe(true);
  });

  it('requires every word (AND), in any order, name or description', () => {
    expect(matchesQuery(items[0]!, 'coi tu nhien')).toBe(true);
    expect(matchesQuery(items[0]!, 'coi go')).toBe(false);
  });

  it('empty query matches everything', () => {
    expect(matchesQuery(items[1]!, '   ')).toBe(true);
  });
});

describe('queryCatalog', () => {
  it('combines category + search + sort (FR-6.2)', () => {
    const result = queryCatalog(items, { category: 'Túi', query: 'coi', sort: 'price-asc' });
    expect(names(result)).toEqual(['Ba lô cói', 'Túi cói đan tay']);
  });

  it('defaults to all categories, no query, default sort', () => {
    expect(queryCatalog(items)).toHaveLength(4);
  });

  it('returns empty array when nothing matches', () => {
    expect(queryCatalog(items, { query: 'khong co' })).toEqual([]);
  });
});

describe('getPriceRange', () => {
  it('no photo prices: min = max = base, does not vary', () => {
    expect(getPriceRange(120000)).toEqual({ min: 120000, max: 120000, varies: false });
    expect(getPriceRange(120000, [undefined, undefined])).toEqual({
      min: 120000,
      max: 120000,
      varies: false,
    });
  });

  it('includes per-photo prices above and below the base', () => {
    expect(getPriceRange(120000, [undefined, 150000, 100000])).toEqual({
      min: 100000,
      max: 150000,
      varies: true,
    });
  });

  it('photo price equal to base does not count as varying', () => {
    expect(getPriceRange(120000, [120000]).varies).toBe(false);
  });
});
