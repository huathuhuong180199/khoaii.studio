# 01 – Requirements

_Source: stakeholder interview, 2026-11-28_

## 1. Business context

| Item               | Decision                                                                                          |
| ------------------ | ------------------------------------------------------------------------------------------------- |
| Goal               | Online catalog / portfolio. Customers **view only**; ordering happens offline.                    |
| Target market      | Vietnam                                                                                           |
| Language           | Vietnamese only (`lang="vi"`)                                                                     |
| Currency           | VND, formatted `250.000 ₫` (`Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })`) |
| Catalog size       | Fewer than 30 products, rarely changes                                                            |
| Content management | **No database / no CMS.** Products are edited directly in code by the owner/developer.            |
| Hosting            | Free static host (Netlify / Cloudflare Pages / Vercel)                                            |
| Design direction   | Warm craft: earthy palette, soft textures, handmade feel                                          |
| Deadline           | ~2 weeks                                                                                          |

### Out of scope (explicit)

- Shopping cart, checkout, payment
- User accounts / login
- Contact form, "ask about this item" buttons (not selected; see open questions)
- Stock / availability status, sold-out labels
- Separate product detail pages, About page, Contact page
- Admin panel, database, CMS
- Multi-language

## 2. Functional requirements

### FR-1 Home page

- FR-1.1 Header with shop name / logo.
- FR-1.2 Short hero/intro section (headline + 1 image) setting the handmade tone.
- FR-1.3 Product grid showing all products below the hero.
- FR-1.4 Footer with shop name and copyright.

### FR-2 Product card (in grid)

- FR-2.1 Shows cover photo, product name, price in VND.
- FR-2.2 Whole card is clickable (and keyboard-focusable) → opens product modal (FR-3).

### FR-3 Product modal (popup gallery)

- FR-3.1 Opens on card click; shows name, price, description, category.
- FR-3.2 Photo gallery: multiple photos (target 3–6), main image + thumbnails, prev/next arrows, swipe on mobile.
- FR-3.3 Closes via ✕ button, `Esc` key, or click on backdrop.
- FR-3.4 Updates URL hash (e.g. `#p/tui-coi-dan-tay`) so a product link can be shared and opened directly; back button closes modal.
- FR-3.5 Locks page scroll while open; focus is trapped inside and returned to the card on close.
- FR-3.6 _(added 2026-11-28)_ **Per-photo price variants:** a photo may carry its own price and label
  (e.g. a more expensive custom version). The modal price + label follow the active photo; the grid
  card shows "Từ <lowest price>" when a product's prices differ. Sorting by price (Epic 4) should use
  the lowest price (`data-price` on the card already holds it).

### FR-4 Category filter

- FR-4.1 Category chips/tabs above the grid, plus "Tất cả" (All).
- FR-4.2 Categories are derived from product data (no separate config needed).
- FR-4.3 Selecting a category filters the grid instantly (client-side).

### FR-5 Search

- FR-5.1 Search box filters products by name (and optionally description).
- FR-5.2 **Diacritic-insensitive** matching: typing `tui coi` matches `Túi cói`. (Normalize with `NFD` + strip combining marks + `đ→d`.)
- FR-5.3 Shows an empty-state message when nothing matches ("Không tìm thấy sản phẩm").

### FR-6 Sort

- FR-6.1 Sort options: Default (curated order), Giá thấp → cao, Giá cao → thấp.
- FR-6.2 Filter, search and sort combine (AND) and work together.

### FR-7 Product data (in code)

Each product is a typed entry validated at build time. Fields:

| Field         | Type                                | Required | Notes                                                                                                                      |
| ------------- | ----------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------- |
| `slug`        | string                              | ✔        | URL-safe id, unique                                                                                                        |
| `name`        | string                              | ✔        | Vietnamese name                                                                                                            |
| `price`       | number                              | ✔        | Integer VND, e.g. `250000`                                                                                                 |
| `category`    | string                              | ✔        | e.g. "Túi", "Trang sức", "Trang trí"                                                                                       |
| `description` | string                              | ✔        | Short paragraph                                                                                                            |
| `images`      | (string \| {src, price?, label?})[] | ✔        | ≥1; first = cover. Stored next to the data: `src/content/products/<slug>/`. Object form = per-photo price variant (FR-3.6) |
| `order`       | number                              | –        | Default sort position                                                                                                      |
| `featured`    | boolean                             | –        | Reserved for future use                                                                                                    |

Build must **fail** with a clear message if a product is missing a required field or an image file.

### FR-8 Dev feedback tool (local only)

See [03-dev-feedback-tool.md](03-dev-feedback-tool.md). Must never ship to production.

## 3. Non-functional requirements

| ID                    | Requirement                                                                                                                |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| NFR-1 Performance     | Lighthouse Performance ≥ 90 on mobile. Images auto-optimized (WebP/AVIF, responsive `srcset`, lazy-loaded below the fold). |
| NFR-2 Responsive      | Mobile-first; works from 360 px to desktop. Grid: 2 cols mobile, 3 tablet, 4 desktop.                                      |
| NFR-3 Accessibility   | WCAG 2.1 AA basics: alt text on all images, keyboard navigable, visible focus, modal as `role="dialog"` with `aria-modal`. |
| NFR-4 SEO             | `<title>`, meta description, Open Graph image, `lang="vi"`, sitemap, favicon.                                              |
| NFR-5 Fonts           | Font must support Vietnamese diacritics (e.g. Be Vietnam Pro, Lora, Playfair Display with `vietnamese` subset).            |
| NFR-6 Browser support | Latest 2 versions of Chrome, Safari (iOS), Edge, Firefox; Zalo/Facebook in-app browsers.                                   |
| NFR-7 Cost            | ₫0 running cost (free static hosting; domain optional).                                                                    |
| NFR-8 Maintainability | Adding a product = add a folder of images + one data entry; no other code changes. Documented in project README.           |

## 4. Technical approach

- **Framework:** Astro (static output, `output: 'static'`).
- **Data:** Astro Content Collection (`src/content/products/*.json` or a single `products.ts`) with Zod schema → build-time validation.
- **Images:** `astro:assets` `<Image />` / `getImage()` for optimization.
- **Interactivity:** small vanilla TS island (filter/search/sort/modal); no heavy UI framework needed.
- **Styling:** Astro scoped CSS + CSS custom properties for design tokens.
- **Deploy:** Git push → Netlify/Cloudflare Pages auto-build.
