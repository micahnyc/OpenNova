// Writes each game's data/credits.json: one credit for every model its data uses from
// the shared asset folder (OPENNOVA_ASSET_DIR), read from the info/ folder of that
// model's folder (licence.txt and url.txt, as saved with the download). Then lists every
// model folder in the shared folder whose licence info is missing or not understood.
//
// Usage: npm run credits
//
// See common/backend/src/licence.ts for the licences understood. To correct a credit by
// hand, edit it in credits.json and add "edited": true, and this script leaves it alone.
// Credits for models no longer used are removed. `npm test` checks every game's credits.

import { existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findModel } from '../backend/src/assets.ts';
import { type Credit, creditProblems, modelsUsed, readCredits } from '../backend/src/credits.ts';
import { auditAssetFolder, creditFromInfo, modelFolderOf } from '../backend/src/licence.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const games = ['freestartrader', 'freelunarbase'];
const assetDir = process.env.OPENNOVA_ASSET_DIR?.trim();

let failed = false;
for (const game of games) {
  const gameRoot = path.join(root, game);
  const dataDir = path.join(gameRoot, 'data');
  const ownModels = [path.join(gameRoot, 'assets', 'models')];
  const old = new Map(readCredits(dataDir).models.map((c) => [c.model, c]));
  const models: Credit[] = [];

  for (const model of modelsUsed(dataDir)) {
    if (findModel(ownModels, model)) continue;
    const kept = old.get(model);
    if (kept && (kept as { edited?: boolean }).edited) {
      models.push(kept);
      continue;
    }
    const file = assetDir ? findModel([path.resolve(assetDir)], model) : undefined;
    if (!file) {
      if (kept) models.push(kept);
      console.warn(`${game}: can't find ${model}${assetDir ? ` in ${assetDir}` : ': set OPENNOVA_ASSET_DIR'}`);
      continue;
    }
    const { credit, problem } = creditFromInfo(model, modelFolderOf(file));
    if (credit) models.push(credit);
    else console.warn(`${game}: ${problem}`);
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

if (assetDir && existsSync(assetDir)) {
  const audit = auditAssetFolder(assetDir);
  const bad = audit.filter((a) => a.problem);
  console.log(`\nShared folder: ${audit.length} model folders, ${bad.length} without proper licence info`);
  for (const a of bad) console.warn(`  ${path.relative(assetDir, a.folder)}: ${a.problem}`);
}
if (failed) process.exitCode = 1;
