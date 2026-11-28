/**
 * Normalize Vietnamese text for accent-insensitive search.
 * normalizeVi("  Túi CÓI  Đan ") → "tui coi dan"
 *
 * - removes tone marks and vowel marks (NFD + strip combining chars)
 * - đ/Đ → d (not a combining mark, so handled separately)
 * - lowercase, collapses whitespace, trims
 */
export function normalizeVi(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}
