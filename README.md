# Handmade Product Catalog

Static, view-only website showcasing handmade products (Vietnamese, prices in VND).
Built with [Astro](https://astro.build). No database — all content lives in code.

Project requirements and task breakdown: see [`notes/`](notes/README.md).

## Requirements

- Node.js 20 LTS or newer (`node -v`)
- Git

## Commands

| Command             | What it does                                                   |
| ------------------- | -------------------------------------------------------------- |
| `npm install`       | Install dependencies                                           |
| `npm run dev:local` | Start dev server at http://localhost:4321 and open the browser |
| `npm run dev`       | Start dev server without opening the browser                   |
| `npm run build`     | Type-check and build the static site into `dist/`              |
| `npm run preview`   | Serve the built `dist/` locally                                |
| `npm test`          | Run unit tests (Vitest)                                        |
| `npm run format`    | Format all files with Prettier                                 |

## Project structure

```
src/
  content.config.ts         product schema (fields, types, validation rules)
  content/products/<slug>/  one folder per product: product.json + photos
  components/               UI components (Header, ProductCard, ProductModal, …)
  layouts/                  page layouts
  lib/                      helpers: formatPrice, normalizeVi, catalog (sort/filter/search)
  styles/                   design tokens & global CSS
  dev/                      dev-only feedback toolbar (never shipped to production)
  pages/index.astro         the Home page
public/                     static files served as-is (favicon, robots.txt)
notes/                      requirements & planning docs
```

## How to add a product

### Fastest way: import a folder of photos

Put the original photos for one product in a folder (e.g. `product_image/product-15/`, straight
from Zalo or your phone — any size), then run:

```powershell
npm run import:photos -- product_image/product-15 moc-khoa-tho-trang
```

This keeps the original photo order, skips phone screenshots (camera buttons visible), resizes
to 1600 px and saves `01.jpg, 02.jpg, …` into `src/content/products/moc-khoa-tho-trang/`, then
creates a `product.json` with `TODO` values — open it and fill in name, price, category,
description (see the table below). Running it again for an existing product refreshes the photos
and keeps your texts. `product_image/` (originals) is not committed to git — keep a backup.

### Manual way

Each product is one folder in `src/content/products/`. You can also copy an existing folder
and change it.

1. **Create the folder.** Its name is the product's link id (slug): lowercase letters `a–z`,
   numbers and dashes only — **no Vietnamese accents, no spaces**.
   - ✅ `moc-khoa-meo-cam` ❌ `Móc khóa mèo cam` ❌ `meo_cam`
2. **Add photos** to the folder (3–6 recommended, `.jpg`/`.png`/`.webp`, ≥ 1600 px on the long side).
   Name them `1.jpg`, `2.jpg`, … — the **first photo in the list is the cover** shown in the grid.
   Large photos are fine: they are resized and converted to WebP automatically.
3. **Create `product.json`** in the same folder:

   ```json
   {
     "name": "Móc khóa mèo cam",
     "price": 120000,
     "category": "Mèo",
     "description": "Bé mèo cam má hồng mặc váy hồng phối caro, đính nút áo nhiều màu.",
     "images": ["./01.jpg", "./02.jpg", "./03.jpg"],
     "order": 1
   }
   ```

   | Field         | Required | Notes                                                                       |
   | ------------- | -------- | --------------------------------------------------------------------------- |
   | `name`        | ✔        | Product name, in Vietnamese                                                 |
   | `price`       | ✔        | Whole number in VND, **no dots or ₫**: `450000` → shown as `450.000 ₫`      |
   | `category`    | ✔        | Spell it exactly the same for every product in that category (filter chips) |
   | `description` | ✔        | Short paragraph; also searchable                                            |
   | `images`      | ✔        | At least one; paths start with `./`. A photo can have its own price (below) |
   | `order`       |          | Lower number shows first. Products without it appear last, A→Z              |
   | `featured`    |          | `true` / `false` — reserved for future use                                  |

4. **Check it:** run `npm run dev:local`. If something is wrong (missing field, price written as
   text, misspelled photo name, invalid folder name) the dev server / build stops and tells you
   exactly which product and field to fix.
   _Note:_ after adding the very first product or changing `src/content.config.ts`, restart the
   dev server.
5. **Publish:** commit and push — the host rebuilds and redeploys automatically.

To **remove** a product, delete its folder. To **edit** one, change its `product.json` or photos.

### Different price for some photos (custom / special versions)

If some photos show a more expensive (or cheaper) version, replace that photo's line in `images`
with an object holding its own `price` and, optionally, a `label`:

```json
"images": [
  "./01.jpg",
  "./02.jpg",
  { "src": "./03.jpg", "price": 150000, "label": "Mẫu váy ren đặc biệt" },
  "./04.jpg"
]
```

- In the popup, the price changes (with a short highlight) when the customer swipes to that photo,
  and the label appears under the price. Other photos show the product's normal `price`.
- In the product grid the card shows **"Từ 120.000 ₫"** (the lowest price) when prices differ.
- `npm run import:photos` keeps these entries when you re-import, but it renumbers photos — check
  they still point at the right ones.

> The 14 products currently in the repo have **draft names, descriptions and prices**
> (all 120.000 ₫, bộ đôi 220.000 ₫) written from the photos. Check every `product.json` before launch.

## Publishing (GitHub Pages)

Live site: **https://huathuhuong180199.github.io/khoaii.studio/**

Every push to `main` rebuilds and republishes the site automatically
(`.github/workflows/deploy.yml`: install → tests → build → deploy, about 2 minutes).
Follow progress in the repo's **Actions** tab; if a run fails the live site stays on the previous
version. To redeploy without changes: Actions → "Deploy to GitHub Pages" → **Run workflow**.

- The site lives under `/khoaii.studio/`: link to files with `withBase('/file.png')` from
  `src/lib/url.ts`, never a bare `/file.png`. Local dev still runs at `http://localhost:4321/`.
- To test a production build exactly like GitHub does:
  `$env:BASE_PATH='/khoaii.studio'; npm run build; npx astro preview` →
  http://localhost:4321/khoaii.studio/
- Custom domain later (e.g. `khoaii.studio`): change `SITE_URL` / `BASE_PATH=/` in the workflow and
  add the domain under Settings → Pages.
- Only the owner can push (no collaborators). `main` is protected by the `protect-main` ruleset:
  it can't be deleted or force-pushed.

## UI feedback tool (local only)

Point at anything on the page, write what should change, and hand the list to an AI assistant.
Only exists while running the dev server — it is never part of the built/deployed site.

1. `npm run dev:local`, then click the **💬 UI Feedback** icon in the Astro toolbar at the bottom
   of the page. Picking mode starts (crosshair cursor).
2. Hover → the element is outlined with its tag, component and size. **Click** it → a note box
   opens. Type, then **Ctrl+Enter** (or Save). A numbered pin marks the element.
   - Clicking while picking never triggers the page (links/popup don't open).
   - **Esc** stops picking so you can use the page normally (e.g. open a product popup), then
     press **🎯 Pick element** again. Works inside the product popup too.
3. Notes are listed in the panel (edit ✎ / delete ✕) and kept in this browser across reloads.
4. Export:
   - **Copy for AI** → Markdown in your clipboard: paste it into your AI chat.
   - **Save to notes/** → writes `notes/feedback/<date_time>.md` in the project, so an AI working
     in this repo can read it directly ("fix the feedback in notes/feedback/2026-11-28_165221.md").
5. **Clear all** when done. Each note records page, component file + line
   (e.g. `src/components/ProductCard.astro:42`), CSS selector, element text, size and viewport.

Code: `src/dev/feedback/` (`integration.mjs` registers it in `astro.config.mjs`, `app.ts` is the UI).
