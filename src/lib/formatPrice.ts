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
