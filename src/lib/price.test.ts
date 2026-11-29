import { describe, expect, it } from 'vitest';
import { getPriceRange } from './catalog';
import { formatPriceRange } from './formatPrice';
import { parsePrice } from './price';

const fmt = (s: string) => s.replace(/ /g, ' ');

describe('parsePrice', () => {
  it('accepts a whole number', () => {
    expect(parsePrice(120000)).toEqual({ min: 120000, max: 120000 });
  });

  it('accepts a range written in different ways', () => {
    const r = { min: 155000, max: 175000 };
    expect(parsePrice('155000-175000')).toEqual(r);
    expect(parsePrice('155000 - 175000')).toEqual(r);
    expect(parsePrice('155.000 – 175.000')).toEqual(r);
  });

  it('accepts a single amount written as text', () => {
    expect(parsePrice('120000')).toEqual({ min: 120000, max: 120000 });
  });

  it('rejects bad values with a message', () => {
    expect(typeof parsePrice('175000-155000')).toBe('string'); // reversed
    expect(typeof parsePrice('abc')).toBe('string');
    expect(typeof parsePrice(0)).toBe('string');
    expect(typeof parsePrice(12.5)).toBe('string');
  });
});

describe('formatPriceRange', () => {
  it('shows one price when min = max', () => {
    expect(fmt(formatPriceRange({ min: 120000, max: 120000 }))).toBe('120.000 ₫');
  });
  it('shows "min – max ₫" for a range', () => {
    expect(fmt(formatPriceRange({ min: 155000, max: 175000 }))).toBe('155.000 – 175.000 ₫');
  });
});

describe('getPriceRange with ranges', () => {
  it('spans the lowest min and highest max', () => {
    expect(getPriceRange({ min: 155000, max: 175000 }, [undefined, 120000])).toEqual({
      min: 120000,
      max: 175000,
      varies: true,
    });
  });
  it('a range base price always varies', () => {
    expect(getPriceRange({ min: 155000, max: 175000 }).varies).toBe(true);
  });
});
