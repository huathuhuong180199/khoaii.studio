#!/usr/bin/env node
/**
 * Import a folder of product photos into the site.
 *
 *   npm run import:photos -- <source-folder> <slug>
 *   npm run import:photos -- product_image/product-15 moc-khoa-tho-trang
 *
 * What it does:
 *  - sorts photos in their original order (Zalo exports: 20-char hash + sequence number,
 *    otherwise alphabetical)
 *  - skips phone screenshots (very tall images, e.g. camera app with buttons visible)
 *  - fixes rotation, resizes to max 1600 px on the long side, saves as 01.jpg, 02.jpg, …
 *    into src/content/products/<slug>/  (originals are never modified)
 *  - creates product.json with a draft template if it doesn't exist yet,
 *    or updates only its "images" list if it does (per-photo prices/labels are kept)
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import sharp from 'sharp';

const MAX_SIDE = 1600;
const SCREENSHOT_RATIO = 0.5; // width / height below this = phone screenshot
const PHOTO_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.heic', '.avif']);
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const [srcArg, slug] = process.argv.slice(2);
if (!srcArg || !slug) {
  console.error('Usage: npm run import:photos -- <source-folder> <slug>');
  process.exit(1);
}
if (!SLUG_PATTERN.test(slug)) {
  console.error(`Invalid slug "${slug}". Use lowercase a-z, 0-9 and dashes, no accents.`);
  process.exit(1);
}

const src = resolve(srcArg);
const dest = resolve('src/content/products', slug);

/** Zalo file names: <20 hex chars><sequence>.jpg → sort by the sequence number. */
const zaloSeq = (name) => {
  const m = /^[0-9a-f]{20}(\d+)$/i.exec(name.replace(/\.[^.]+$/, ''));
  return m ? Number(m[1]) : null;
};
const files = readdirSync(src).filter((f) => PHOTO_EXT.has(extname(f).toLowerCase()));
const allZalo = files.every((f) => zaloSeq(f) !== null);
files.sort((a, b) =>
  allZalo ? zaloSeq(a) - zaloSeq(b) : a.localeCompare(b, 'en', { numeric: true }),
);

// fresh copy of photos; keep product.json
mkdirSync(dest, { recursive: true });
for (const f of readdirSync(dest)) if (f !== 'product.json') rmSync(join(dest, f));

const images = [];
const skipped = [];
for (const [i, file] of files.entries()) {
  const input = sharp(join(src, file)).rotate(); // apply EXIF orientation
  const meta = await input.metadata();
  const portrait = (meta.orientation ?? 1) >= 5;
  const w = portrait ? meta.height : meta.width;
  const h = portrait ? meta.width : meta.height;
  if (w / h < SCREENSHOT_RATIO) {
    skipped.push(`#${i + 1} ${file} (${w}×${h}, looks like a screenshot)`);
    continue;
  }
  const name = `${String(images.length + 1).padStart(2, '0')}.jpg`;
  await input
    .resize(MAX_SIDE, MAX_SIDE, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(join(dest, name));
  images.push(`./${name}`);
}

const jsonPath = join(dest, 'product.json');
let data;
if (existsSync(jsonPath)) {
  const old = JSON.parse(readFileSync(jsonPath, 'utf8'));
  // Keep per-photo price/label entries ({ "src": "./05.jpg", "price": … }) for photos that still exist.
  const extras = new Map(
    (old.images ?? []).filter((e) => typeof e === 'object' && e?.src).map((e) => [e.src, e]),
  );
  const merged = images.map((src) => extras.get(src) ?? src);
  const lost = [...extras.keys()].filter((src) => !images.includes(src));
  for (const src of lost)
    console.warn(`  ⚠ photo ${src} no longer exists — its price/label was removed`);
  if (extras.size > lost.length) {
    console.warn(
      `  ⚠ kept ${extras.size - lost.length} per-photo price(s). Photos are renumbered on import: ` +
        `check they still point at the right photos.`,
    );
  }
  data = { ...old, images: merged };
} else {
  data = {
    name: 'TODO tên sản phẩm',
    price: 100000,
    category: 'TODO',
    description: 'TODO mô tả sản phẩm.',
    images,
  };
}
writeFileSync(jsonPath, JSON.stringify(data, null, 2) + '\n', 'utf8');

console.log(`✔ ${slug}: ${images.length} photos → src/content/products/${slug}/`);
for (const s of skipped) console.log(`  skipped ${s}`);
