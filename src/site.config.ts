/**
 * Shop-wide settings. Edit these texts to change the header, hero, footer and SEO.
 * Logo files: src/assets/brand/ (logo.webp = full logo, logo-mark.png = mascot icon),
 * favicons in public/ — regenerate them if the logo changes.
 */
export const site = {
  /** Shown in header, footer, browser tab and when shared on Zalo / Facebook. */
  name: 'Khoaii.studio',
  /** Brand slogan from the logo. */
  slogan: 'have a nice day ♡',
  /** Short line under the name in the footer and in the browser tab. */
  tagline: 'Móc khóa thú bông handmade',
  /** Used for Google results and link previews (≤ 160 characters). */
  description:
    'Móc khóa thú bông làm thủ công bằng tay: mèo, gấu, hổ, chim cánh cụt… nhỏ xinh để đeo balo, túi xách hoặc làm quà tặng.',

  hero: {
    eyebrow: 'Handmade · Nhỏ xinh · Độc bản',
    title: 'Móc khóa thú bông làm bằng cả trái tim',
    intro:
      'Từng bé mèo, gấu, hổ… được khâu tay tỉ mỉ từ vải, đính nút và phụ kiện xinh xắn. Không bé nào giống hệt bé nào.',
    cta: 'Xem sản phẩm',
  },

  footer: {
    note: 'Sản phẩm thủ công · Làm tại Việt Nam',
  },
} as const;
