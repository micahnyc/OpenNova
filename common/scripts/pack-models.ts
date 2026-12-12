// Packs the models each game may only ship built in (credits with "packed": true, such
// as CGTrader Royalty Free models): encrypts each .glb from the shared asset folder into
// <game>/assets/packed/<model>pack, which only an OpenSpace built with the same key can
// open (module/gameengine/io/modelreaderpacked.h). Run it when making a release; packed
// files are never committed.
//
// Usage: npm run pack-models              pack with the key in $OPENNOVA_ASSET_DIR/keys/pack.key
//        npm run pack-models -- --new-key make that key, once, for the whole team
//
// The key is shared with the team in the asset folder and built into OpenSpace by
// common/scripts/build.ps1. Never commit it or put it anywhere public.

import { createCipheriv, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { findModel } from '../backend/src/assets.ts';
import { modelsUsed, readCredits } from '../backend/src/credits.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const games = ['freestartrader', 'freelunarbase'];
const Magic = Buffer.from('OSPACK01', 'ascii');

const { values } = parseArgs({ options: { 'new-key': { type: 'boolean', default: false } } });
const assetDir = process.env.OPENNOVA_ASSET_DIR?.trim();
if (!assetDir || !existsSync(assetDir)) {
  console.error('Set OPENNOVA_ASSET_DIR to the shared asset folder.');
  process.exit(1);
}
const keyFile = path.join(assetDir, 'keys', 'pack.key');

if (values['new-key']) {
  if (existsSync(keyFile)) {
    console.error(`${keyFile} already exists. A new key would make every packed model and `
      + 'every OpenSpace built with the old one useless; delete it by hand if you mean to.');
    process.exit(1);
  }
  mkdirSync(path.dirname(keyFile), { recursive: true });
  writeFileSync(keyFile, `${randomBytes(32).toString('hex')}\n`);
  console.log(`Made ${keyFile}. Rebuild OpenSpace (common/scripts/build.ps1) to build it in.`);
  process.exit(0);
}

if (!existsSync(keyFile)) {
  console.error(`No key at ${keyFile}: make one with npm run pack-models -- --new-key`);
  process.exit(1);
}
const key = Buffer.from(readFileSync(keyFile, 'utf8').trim(), 'hex');
if (key.length !== 32) {
  console.error(`${keyFile} must hold 64 hex digits`);
  process.exit(1);
}

/** "OSPACK01", a 12-byte nonce, then the .glb under ChaCha20 with the counter at 0. */
export function pack(glb: Buffer, packKey: Buffer): Buffer {
  const nonce = randomBytes(12);
  // OpenSSL's chacha20 takes a 16-byte IV: the 32-bit block counter, then the nonce.
  const cipher = createCipheriv('chacha20', packKey, Buffer.concat([Buffer.alloc(4), nonce]));
  return Buffer.concat([Magic, nonce, cipher.update(glb), cipher.final()]);
}

let packed = 0;
for (const game of games) {
  const dataDir = path.join(root, game, 'data');
  const used = new Set(modelsUsed(dataDir));
  for (const credit of readCredits(dataDir).models) {
    if (!credit.packed || !used.has(credit.model)) continue;
    const source = findModel([path.resolve(assetDir)], credit.model);
    if (!source?.toLowerCase().endsWith('.glb')) {
      console.error(`${game}: can't find ${credit.model} in ${assetDir}`);
      process.exitCode = 1;
      continue;
    }
    const out = path.join(root, game, 'assets', 'packed', `${credit.model}pack`);
    mkdirSync(path.dirname(out), { recursive: true });
    writeFileSync(out, pack(readFileSync(source), key));
    console.log(`${game}: packed ${credit.model} -> ${path.relative(root, out)}`);
    packed++;
  }
}
console.log(`${packed} model${packed === 1 ? '' : 's'} packed`);
