// Writes each game's data/credits.json: one credit for every model its data uses from
// the shared asset folder (OPENNOVA_ASSET_DIR), read from the info/ folder of that
// model's folder (licence.txt and url.txt, as saved with the download).
//
// Usage: npm run credits
//
// Sketchfab's licence line and Creative Commons links are understood; anything else is
// recorded with its text and flagged. To correct a credit by hand, edit it in
// credits.json and add "edited": true, and this script leaves it alone. Credits for
// models no longer used are removed. Then `npm test` checks every game's credits.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findModel } from '../backend/src/assets.ts';
import { type Credit, creditProblems, modelsUsed, readCredits } from '../backend/src/credits.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const games = ['freestartrader', 'freelunarbase'];
const assetDir = process.env.OPENNOVA_ASSET_DIR?.trim();

/** SPDX ids for Creative Commons licence links; true if an open-source game may ship it. */
function creativeCommons(url: string): { license: string; redistributable: boolean } | undefined {
  if (/creativecommons\.org\/publicdomain\/zero\/1\.0/i.test(url)) {
    return { license: 'CC0-1.0', redistributable: true };
  }
  const m = /creativecommons\.org\/licenses\/([a-z-]+)\/(\d\.\d)/i.exec(url);
  if (!m) return undefined;
  const kind = m[1]!.toLowerCase();
  return {
    license: `CC-${kind.toUpperCase()}-${m[2]}`,
    redistributable: kind === 'by' || kind === 'by-sa',
  };
}

function readInfo(dir: string, name: string): string {
  const file = path.join(dir, 'info', name);
  return existsSync(file) ? readFileSync(file, 'utf8').trim() : '';
}

/** A credit from the info/ folder of the model's own folder. */
function creditFor(model: string, file: string): Credit {
  // .../<model folder>/converted/<name>.glb, or a file directly in the model folder.
  let folder = path.dirname(file);
  if (path.basename(folder).toLowerCase() === 'converted') folder = path.dirname(folder);
  const licence = readInfo(folder, 'licence.txt') || readInfo(folder, 'license.txt');
  const url = readInfo(folder, 'url.txt').split(/\s+/)[0] || null;

  // Sketchfab: "Title" (https://skfb.ly/...) by Author is licensed under Name (link).
  const sketchfab = /^"(.+?)"\s*\((\S+?)\)\s+by\s+(.+?)\s+is licensed under\s+(.+?)\s*\((\S+?)\)/s
    .exec(licence);
  if (sketchfab) {
    const [, title, short, author, licenceName, licenseUrl] = sketchfab;
    const cc = creativeCommons(licenseUrl!);
    return {
      model,
      title: title!.replace(/\s+/g, ' ').trim(),
      author: author!.trim(),
      source: url ?? short!,
      license: cc?.license ?? `LicenseRef-${licenceName!.replace(/\W+/g, '-')}`,
      licenseUrl: licenseUrl!,
      redistributable: cc?.redistributable ?? false,
      attribution: `"${title!.replace(/\s+/g, ' ').trim()}" by ${author!.trim()}, `
        + `${cc?.license.replace(/-(?=\d)/, ' ').replace(/-/g, ' ') ?? licenceName}. `
        + 'Converted to glTF, with smaller textures.',
    };
  }

  const cc = creativeCommons(licence);
  const firstLine = licence.split(/\r?\n/)[0]?.trim() || 'no licence.txt';
  return {
    model,
    title: path.basename(folder),
    author: null,
    source: url,
    license: cc?.license ?? `LicenseRef-${firstLine.replace(/\W+/g, '-')}`,
    licenseUrl: null,
    redistributable: cc?.redistributable ?? false,
    attribution: `${path.basename(folder)}${url ? ` (${url})` : ''}`,
  };
}

let failed = false;
for (const game of games) {
  const gameRoot = path.join(root, game);
  const dataDir = path.join(gameRoot, 'data');
  const ownModels = [path.join(gameRoot, 'assets', 'models')];
  const before = readCredits(dataDir);
  const old = new Map(before.models.map((c) => [c.model, c]));
  const models: Credit[] = [];

  for (const model of modelsUsed(dataDir)) {
    if (findModel(ownModels, model)) continue;
    const kept = old.get(model);
    if (kept && (kept as { edited?: boolean }).edited) {
      models.push(kept);
      continue;
    }
    const file = assetDir ? findModel([path.resolve(assetDir)], model) : undefined;
    if (file) models.push(creditFor(model, file));
    else if (kept) models.push(kept);
    else console.warn(`${game}: can't find ${model}${assetDir ? ` in ${assetDir}` : ': set OPENNOVA_ASSET_DIR'}`);
  }

  const file = path.join(dataDir, 'credits.json');
  if (models.length || existsSync(file)) {
    writeFileSync(file, `${JSON.stringify({ models }, null, 2)}\n`);
    console.log(`${game}: ${models.length} credit${models.length === 1 ? '' : 's'} in ${path.relative(root, file)}`);
  }
  for (const problem of creditProblems(dataDir, gameRoot)) {
    console.warn(`${game}: ${problem}`);
    failed = true;
  }
}
if (failed) process.exitCode = 1;
