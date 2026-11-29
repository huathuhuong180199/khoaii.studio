# 02 – Task Breakdown

Estimates in ideal dev-days (d). Total ≈ 9–10 d → fits the ~2-week window with buffer.

Legend: `[ ]` todo · **AC** = acceptance criteria · deps = dependencies

---

## Epic 0 – Project setup (0.5 d)

- [x] **T0.1 Init Astro project**: `npm create astro@latest`, TypeScript strict, `output: 'static'`.
      AC: `npm run dev` serves a blank page; `npm run build` outputs `dist/`.
- [x] **T0.2 Scripts**: add `dev:local` (dev server + feedback tool enabled), `build`, `preview`.
      AC: `npm run dev:local` starts on `localhost:4321`.
- [ ] **T0.3 Repo hygiene**: git init, `.gitignore`, Prettier, README with "how to add a product".

> Status 2026-11-28: Node 26.13.1 LTS, Git 2.56.1, Astro 7.4 installed. `npm run build` passes (0 errors),
> dev server returns 200 on localhost:4321 with dev toolbar. Git repo initialised on `main`; first commit
> pending git user identity. "How to add a product" README section completed in Epic 2.

- [x] **T0.4 Folder structure**
  ```
  src/
    assets/products/<slug>/*.jpg
    content/products/            # or src/data/products.ts
    components/  (Header, Hero, ProductGrid, ProductCard, ProductModal, Filters, Footer)
    lib/         (formatPrice.ts, normalizeVi.ts)
    styles/      (tokens.css, global.css)
    dev/         (feedback toolbar app – see 03)
    pages/index.astro
  ```

## Epic 1 – Design system (1 d)

- [x] **T1.1 Moodboard & palette**: warm craft, earthy tones (e.g. linen, terracotta, olive, walnut). Define tokens in `tokens.css`.
- [x] **T1.2 Typography**: a heading + body font pair with Vietnamese subset; test diacritics (ắ ằ ẳ ẵ ặ ơ ư đ).
- [x] **T1.3 Base components styling**: buttons/chips, card, modal, inputs; subtle paper/texture background.
      AC: tokens used everywhere; no hard-coded colors in components.

> Status 2026-11-28: done. Palette linen / walnut / terracotta / olive, all text pairs WCAG AA (ratios in
> `tokens.css` header). Fonts: Lora Variable (headings) + Be Vietnam Pro 400/500/600 (body), self-hosted via
> Fontsource. Classes in `src/styles/components.css`: `.btn`, `.icon-btn`, `.chip[aria-pressed]`, `.input`,
> `.select`, `.card`, `.modal` (bottom sheet on mobile), `.badge`, `.price`, `.eyebrow`, `.container`.
> Dev-only preview at http://localhost:4321/styleguide (not in production build).

## Epic 2 – Product data layer (1 d)

> Status 2026-11-28: T2.1–T2.3 done. Changed from the plan: each product is **one folder**
> `src/content/products/<slug>/` holding `product.json` + photos (instead of separate `src/assets/`), so
> adding a product = copying a folder. Schema in `src/content.config.ts`. Helpers in `src/lib/`
> (`formatPrice`, `normalizeVi`, `catalog` = sort/filter/search/categories, browser-safe; `products` =
> build-time `getProducts()`). Vitest: 21 tests passing (`npm test`).
> Validation verified: missing field, price as text, empty images, invalid folder name → `astro sync`
> fails with product + field named. Missing photo file → fails at `astro build` once a page renders the
> images (Epic 3 Home page does) with `ImageNotFound: Could not find requested image ./9.jpg`.
> Seed: 4 placeholder products × 3 generated photos — delete before launch.

- [x] **T2.1 Schema**: Zod schema for product (fields per FR-7).
      AC: build fails with readable error on missing field / duplicate slug / missing image.
- [x] **T2.2 Seed data**: 3–5 sample products with placeholder images for development.
- [x] **T2.3 Helpers**: `formatPrice(250000) → "250.000 ₫"`; `normalizeVi("Túi Đan") → "tui dan"`; unit tests for both.
- [~] **T2.4 Real content entry** _(deps: owner provides photos & text)_: all < 30 products loaded.
  2026-11-28: 14 real products imported from `product_image/product-1…14` (176 photos, resized to
  1600 px, 36.9 MB; originals git-ignored). 6 camera-UI screenshots skipped automatically. Placeholder
  seed products removed. Names/descriptions **drafted from photos**, prices **placeholder**
  (120.000 ₫, bộ đôi 220.000 ₫) → owner to confirm (Q11). Categories by animal: Mèo, Hổ, Chim cánh
  cụt, Chuột, Bộ sưu tập. Reusable importer: `npm run import:photos -- <folder> <slug>`.

## Epic 3 – Page layout (1.5 d)

> Status 2026-11-28: done. Shop texts (name, tagline, hero, footer) live in `src/site.config.ts` —
> still placeholders (Q1). Hero uses featured/first product covers until a real hero photo exists.
> Cards are `<a href="#p/<slug>">` with `data-*` attributes for Epic 4 filtering; Epic 5 will intercept
> the link to open the modal. Gallery data for every product (WebP 480/800/1200 + 160 px thumbs) is
> pre-built into `<script type="application/json" id="product-data">` for Epic 5 — this also makes the
> build fail on any missing photo. Extras: sticky header, skip link, Open Graph tags + 1200 px JPEG
> preview image, `aria-live` result count, empty-state elements.
> Checked in browser (built site): 375 px → 2 cols, 768 px → 3 cols, 1280 px → 4 cols, no horizontal
> scroll, fonts loaded, 0 broken images, keyboard focus visible. `site` in `astro.config.mjs` is still
> `https://example.com` (affects canonical/OG URLs) — set at deploy (T8.3).

- [x] **T3.1 Base layout**: `<html lang="vi">`, meta/SEO head, global styles.
- [x] **T3.2 Header** with logo/shop name.
- [x] **T3.3 Hero** section: headline, short intro, hero image.
- [x] **T3.4 Product grid + card**: optimized cover image, name, price; responsive 2/3/4 columns.
      AC: matches FR-2; images lazy-load; cards are `<button>`/links focusable by keyboard.
- [x] **T3.5 Footer**.

## Epic 4 – Browsing interactions (1.5 d)

> Status 2026-11-28: done — `src/components/Filters.astro` (inside the grid section), client script
> reuses `queryCatalog` from `src/lib/catalog.ts` and reorders/hides the existing cards (no re-render).
> Chips ordered by product count (Tất cả 14, Mèo 9, Bộ sưu tập 2, …) with counts; horizontal scroll on
> phones. Search matches name + description, accents/case ignored, 150 ms debounce, Enter closes the
> phone keyboard. Sort: Nổi bật / Giá thấp → cao / Giá cao → thấp, by lowest price (per-photo prices
> included). Count shows "2 / 14 sản phẩm" when filtered; empty state with "Xóa bộ lọc". URL:
> `?danh-muc=Mèo&q=nau&sap-xep=gia-giam` (replaceState, works with `#p/<slug>` popup links). Filter bar
> hidden without JavaScript (all products still shown). Global `[hidden] { display: none !important }`.
> Tested in browser: Mèo → 9; Mèo + "xam" → 2; price desc → bộ đôi first; "chim canh cut", "GẤU"
> match via description; "zzz" → empty state → reset; shared filter URL restores state; popup opens
> from filtered list and closing keeps filters; 375 px no horizontal scroll, search 16 px.

- [x] **T4.1 Category filter chips** (auto-derived, + "Tất cả").
- [x] **T4.2 Search box** with diacritic-insensitive match, debounced.
- [x] **T4.3 Sort select** (default / price asc / price desc).
- [x] **T4.4 Combine state**: filter AND search AND sort; empty state message.
      AC: e.g. category "Túi" + search "coi" + price asc gives correct, ordered results.
- [x] **T4.5 (nice-to-have)** persist filter/search in URL query so state survives refresh.

## Epic 5 – Product modal & gallery (1.5 d)

> Status 2026-11-28: done — `src/components/ProductModal.astro`. Native `<dialog>` (focus trap/restore by
> the browser), sticky ✕, page scroll lock via `html:has(dialog[open])`. Gallery = CSS scroll-snap
> carousel (native swipe), arrows hidden on touch devices, ←/→ keys, counter "3 / 16", thumbnail strip,
> photos never cropped (`object-fit: contain`), lazy-loaded after the first 2. Product text rendered with
> `textContent` only. Desktop: 2 columns; phones (≤640 px): full-width bottom sheet.
> Tested in browser on the built site: card click opens + URL `#p/<slug>`; shared link opens on load;
> ✕ / Esc / backdrop / back button close and clean the URL; forward re-opens; focus returns to the card;
> 1280 px and 375 px layouts. Not yet tested on a real iPhone/Android or in Zalo/Facebook in-app
> browsers (T7.2).

- [x] **T5.1 Modal shell**: `<dialog>` element, backdrop, close ✕ / Esc / backdrop click, scroll lock, focus trap & restore.
- [x] **T5.2 Gallery**: main image + thumbnails, prev/next, keyboard arrows, touch swipe.
- [x] **T5.3 Content**: name, price, category, description.
- [x] **T5.4 Deep link**: `#p/<slug>` opens modal on load; back button closes.
- [x] **T5.5 Per-photo price variants (FR-3.6)**: `images` entries may be `{ src, price?, label? }`;
      modal price/label follow the active photo with a short highlight; card shows "Từ …" when prices
      differ; importer keeps these entries. Tested with a temporary example on mèo cam (photo 3 →
      150.000 ₫ + label, photo 5 → 99.000 ₫, card "Từ 99.000 ₫"), then reverted — no product uses it yet.
      AC: sharing a link like `site.vn/#p/tui-coi` on Zalo opens that product.

## Epic 6 – Dev feedback tool (1.5 d)

See full spec in [03-dev-feedback-tool.md](03-dev-feedback-tool.md).

> Status 2026-11-28: done — `src/dev/feedback/integration.mjs` (registered in `astro.config.mjs`, only
> when `command === 'dev'`) + `src/dev/feedback/app.ts`. Extras beyond spec: **Save to notes/** writes
> `notes/feedback/<date_time>.md` via the toolbar server channel; edit/delete per note; Esc stops picking.
> Implementation notes:
>
> - Astro's built-in Audit app strips `data-astro-source-file/-loc` right after load → integration
>   injects a `head-inline` MutationObserver that records them during HTML parsing
>   (`window.__uiFeedbackSources`). Importing Astro's internal annotation store did not work (Vite
>   pre-bundles a separate module copy).
> - Everything outside a modal `<dialog>` is inert → the overlay (`<ui-feedback-overlay>`, shadow DOM)
>   moves inside the open product popup; clipboard fallback textarea also lives in the overlay.
>   Tested on a dev server run from a scratch copy (port 4323): picker highlight + label, click does not
>   open the popup (AC5), notes on grid price → `ProductCard.astro:42` and inside the open popup →
>   `ProductModal.astro:76` (AC2), notes persist after reload (AC3), Copy for AI with a real click →
>   "Copied!" (AC4), Save to notes/ wrote the expected Markdown, toggling off restores normal clicks.
>   Clean `npm run build`: 0 matches for feedback code in `dist/` (AC1).

- [x] **T6.1 Astro Dev Toolbar app** skeleton, loaded only in dev.
- [x] **T6.2 Element picker**: hover highlight + click to select; capture selector, component, text, size.
- [x] **T6.3 Note composer** + list of notes, saved in `localStorage`.
- [x] **T6.4 "Copy for AI"** export in Markdown.
- [x] **T6.5 Verify exclusion**: production build contains no feedback code.

## Branding (added 2026-11-28)

- [x] Shop name **Khoaii.studio** + slogan "have a nice day ♡" in `src/site.config.ts`.
- [x] Logo (`src/assets/brand/logo-full.webp`, original 1354×1161 on cream paper #f6efe3) →
      `logo.webp` (full logo crop, footer 160 px), `logo-mark.png` (mascot crop, header 44 px).
- [x] Favicons from the tomato face (`public/favicon-32.png`, `favicon-64.png`), `icon-192.png` and
      `apple-touch-icon.png` from the mascot; old `favicon.svg` removed.
- [x] Logo blends into the page: footer background = `--color-bg`; `.logo-blend` (brightness .975 to
      match the paper-grain texture + 10 % edge fade). Tried `mix-blend-mode: multiply` (darkens cream)
      and colour-to-alpha transparency (paper texture turns blotchy) — both rejected.
- Checked in browser: title "Khoaii.studio – Móc khóa thú bông handmade", og:site_name, favicons, no
  visible box around logos at 1280 px and 375 px.

## Epic 7 – Quality (1 d)

- [ ] **T7.1 Responsive QA**: 360, 390, 768, 1024, 1440 px.
- [ ] **T7.2 Browser QA**: iOS Safari, Android Chrome, Zalo & Facebook in-app browser.
- [ ] **T7.3 Accessibility pass**: keyboard-only walkthrough, alt text, contrast, axe check.
- [ ] **T7.4 Lighthouse**: Perf ≥ 90, A11y ≥ 90, SEO ≥ 90 on mobile.
- [ ] **T7.5 SEO assets**: favicon, OG image, meta description, `sitemap.xml`, `robots.txt`.

## Epic 8 – Deployment (0.5 d)

> Update 2026-11-29: repo transferred to the `khoaiistudio` organization →
> **live at https://khoaiistudio.github.io/khoaii.studio/**. The old
> huathuhuong180199.github.io/khoaii.studio/ address no longer works (GitHub does not redirect Pages).

> Status 2026-11-28: **live at https://huathuhuong180199.github.io/khoaii.studio/** (GitHub Pages).
> Repo `huathuhuong180199/khoaii.studio` made public (free Pages needs a public repo); 0 collaborators;
> ruleset `protect-main` (Active, default branch: restrict deletions + block force pushes, no bypass).
> Pages source = GitHub Actions; `.github/workflows/deploy.yml` runs `npm ci` → `npm test` →
> `npm run build` with `SITE_URL`/`BASE_PATH=/khoaii.studio`, then deploys. First run's deploy job failed
> only because Pages was not enabled yet; re-run succeeded. Live check: 200, all 22 linked assets and
> gallery photos load, `#p/<slug>` deep link opens the popup.

- [x] **T8.1 Push repo** to GitHub.
- [x] **T8.2 Static host**: GitHub Pages via GitHub Actions (instead of Netlify/Cloudflare).
- [ ] **T8.3 Custom domain + HTTPS** _(if owner has a domain, e.g. khoaii.studio)_: set `SITE_URL` and
      `BASE_PATH=/` in the workflow, add the domain in Settings → Pages, DNS records at the registrar.
- [x] **T8.4 Handover doc**: README covers adding/editing products and publishing.

---

## Suggested schedule (2 weeks)

| Day   | Work                                                                  |
| ----- | --------------------------------------------------------------------- |
| 1     | Epic 0, Epic 1 start                                                  |
| 2     | Epic 1, Epic 2 (schema, seed, helpers)                                |
| 3–4   | Epic 3 layout                                                         |
| 4–5   | Epic 6 feedback tool (built early so it helps all later UI iteration) |
| 6–7   | Epic 4 browsing                                                       |
| 8–9   | Epic 5 modal & gallery                                                |
| 10    | T2.4 real content                                                     |
| 11–12 | Epic 7 QA + fixes via feedback tool                                   |
| 13    | Epic 8 deploy                                                         |
| 14    | Buffer                                                                |

## Dependencies on owner

- Product photos (3–6 per item, ideally same background/lighting, ≥ 1600 px long side)
- Product names, prices, categories, descriptions (Vietnamese)
- Shop name, logo (if any), hero photo
- Domain name (optional)
