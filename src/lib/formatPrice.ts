const vnd = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  maximumFractionDigits: 0,
});

/**
 * Format an integer VND amount for display.
 * formatPrice(450000) → "450.000 ₫"  (with a non-breaking space before ₫)
 */
export function formatPrice(amount: number): string {
  return vnd.format(amount);
}

const plain = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });

/**
 * Format a price that may be a range.
 * formatPriceRange({ min: 155000, max: 175000 }) → "155.000 – 175.000 ₫"
 * formatPriceRange({ min: 120000, max: 120000 }) → "120.000 ₫"
 */
export function formatPriceRange({ min, max }: { min: number; max: number }): string {
  return min === max ? formatPrice(min) : `${plain.format(min)} – ${formatPrice(max)}`;
}
