// Makes the small copies of UI artwork that the games use. The original art stays in the
// shared asset folder (OPENNOVA_ASSET_DIR) under <game>/ui-source/; this writes a resized
// WebP copy of each image to <game>/ui/ with the same relative path, which is where the
// backend serves UI images from. A copy newer than its original is left alone.
//
// Usage: npm run ui-images
//
// Images wider than MaxWidth are scaled down; none are scaled up. SVG files are copied
// unchanged.

import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const games = ['freestartrader', 'freelunarbase'];
const MaxWidth = 1600;
const Quality = 85;
const Sources = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif', '.tif', '.tiff']);

const assetDir = process.env.OPENNOVA_ASSET_DIR?.trim();
if (!assetDir || !existsSync(assetDir)) {
  console.error('Set OPENNOVA_ASSET_DIR to the shared asset folder first.');
  process.exit(1);
}

function* files(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* files(full);
    else if (entry.isFile()) yield full;
  }
}

function isFresh(target: string, source: string): boolean {
  return existsSync(target) && statSync(target).mtimeMs >= statSync(source).mtimeMs;
}

let made = 0;
let kept = 0;
for (const game of games) {
  const sourceRoot = path.join(assetDir, game, 'ui-source');
  if (!existsSync(sourceRoot)) continue;
  const targetRoot = path.join(assetDir, game, 'ui');
  for (const source of files(sourceRoot)) {
    const relative = path.relative(sourceRoot, source);
    const extension = path.extname(source).toLowerCase();
    if (extension === '.svg') {
      const target = path.join(targetRoot, relative);
      if (isFresh(target, source)) { kept++; continue; }
      mkdirSync(path.dirname(target), { recursive: true });
      copyFileSync(source, target);
      made++;
      continue;
    }
    if (!Sources.has(extension)) continue;
    const target = path.join(targetRoot, relative.slice(0, -extension.length) + '.webp');
    if (isFresh(target, source)) { kept++; continue; }
    mkdirSync(path.dirname(target), { recursive: true });
    const info = await sharp(source)
      .resize({ width: MaxWidth, withoutEnlargement: true })
      .webp({ quality: Quality })
      .toFile(target);
    const before = statSync(source).size;
    console.log(`${game}/ui/${path.relative(targetRoot, target).replaceAll('\\', '/')}: `
      + `${info.width}x${info.height}, ${Math.round(before / 1024)} KB -> ${Math.round(info.size / 1024)} KB`);
    made++;
  }
}
console.log(`${made} made, ${kept} already up to date.`);
