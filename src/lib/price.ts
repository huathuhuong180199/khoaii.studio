/**
 * Prices in product.json can be a single amount or a range:
 *   "price": 120000
 *   "price": "155000-175000"      (also "155.000 - 175.000" or "155000–175000")
 * Pure module: no Astro imports, safe for tests.
 */
export interface Price {
  min: number;
  max: number;
}

const RANGE = /^\s*(\d[\d.,\s]*?)\s*[-–—]\s*(\d[\d.,\s]*?)\s*$/;
const SINGLE = /^\s*(\d[\d.,\s]*?)\s*$/;
const toInt = (s: string) => Number(s.replace(/[.,\s]/g, ''));

/** Parses a price from product.json. Returns an error message (string) when invalid. */
export function parsePrice(input: number | string): Price | string {
  if (typeof input === 'number') {
    if (!Number.isInteger(input) || input <= 0)
      return 'price must be a whole number of VND greater than 0, e.g. 120000';
    return { min: input, max: input };
  }
  const range = RANGE.exec(input);
  const single = range ? null : SINGLE.exec(input);
  if (!range && !single)
    return `price "${input}" is not valid. Use a number (120000) or a range ("155000-175000")`;
  const min = toInt(range ? range[1]! : single![1]!);
  const max = range ? toInt(range[2]!) : min;
  if (min <= 0) return 'price must be greater than 0';
  if (max < min) return `price range "${input}": the first number must be the lower price`;
  return { min, max };
}
