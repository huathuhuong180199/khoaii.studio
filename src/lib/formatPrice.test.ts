import { describe, expect, it } from 'vitest';
import { formatPrice } from './formatPrice';

// Intl puts a non-breaking space (U+00A0) before ₫; normalize it for readable assertions.
const fmt = (n: number) => formatPrice(n).replace(/ /g, ' ');

describe('formatPrice', () => {
  it('formats VND with dot thousand separators and ₫ suffix', () => {
    expect(fmt(450000)).toBe('450.000 ₫');
    expect(fmt(1250000)).toBe('1.250.000 ₫');
  });

  it('handles small amounts', () => {
    expect(fmt(5000)).toBe('5.000 ₫');
    expect(fmt(900)).toBe('900 ₫');
  });

  it('never shows decimals', () => {
    expect(fmt(99999.6)).toBe('100.000 ₫');
  });

  it('keeps price and ₫ together with a non-breaking space', () => {
    expect(formatPrice(450000)).toContain(' ₫');
  });
});
