// Converts downloaded models in the shared asset folder to .glb, using Blender
// (see common/scripts/models/convert_to_glb.py for what the conversion does).
//
// Usage: npm run convert-models -- [model folder ...] [--z-up] [--turn 180]
//                                   [--max-texture 2048] [--jpeg] [--force]
//
// A model's settings can be kept in <model folder>/info/convert.json, such as
// { "zUp": true, "turn": 180, "jpeg": true }, so converting everything at once gets them right; options
// on the command line override it.
//
// A model folder can be given as a path, or relative to OPENNOVA_ASSET_DIR (for example
// shipmodels/coolbaseship). It must have info/licence.txt and info/url.txt, or it isn't
// converted. With none, every model folder under OPENNOVA_ASSET_DIR is converted, unless its converted .glb is newer than everything else in
// it; --force converts them anyway. Blender is found in its usual install place, on the
// PATH, or from the BLENDER environment variable.

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const script = path.join(path.dirname(fileURLToPath(import.meta.url)), 'models', 'convert_to_glb.py');
const assetDir = process.env.OPENNOVA_ASSET_DIR?.trim();
// npm runs scripts from the repository root; INIT_CWD is where the command was typed.
const cwd = process.env.INIT_CWD ?? process.cwd();

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    'z-up': { type: 'boolean' },
    turn: { type: 'string' },
    jpeg: { type: 'boolean' },
    'max-texture': { type: 'string' },
    force: { type: 'boolean', default: false },
  },
});

function findBlender() {
  if (process.env.BLENDER) return process.env.BLENDER;
  const candidates = [];
  if (process.platform === 'win32') {
    const base = path.join(process.env.ProgramFiles ?? 'C:\\Program Files', 'Blender Foundation');
    if (existsSync(base)) {
      // Newest version first: "Blender 5.3" before "Blender 4.2".
      const versions = readdirSync(base).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
      for (const v of versions) candidates.push(path.join(base, v, 'blender.exe'));
    }
  }
  else if (process.platform === 'darwin') {
    candidates.push('/Applications/Blender.app/Contents/MacOS/Blender');
  }
  return candidates.find((c) => existsSync(c)) ?? 'blender';
}

function resolveFolder(given) {
  const direct = path.resolve(cwd, given);
  if (existsSync(direct)) return direct;
  if (assetDir && existsSync(path.join(assetDir, given))) return path.join(assetDir, given);
  throw new Error(`No folder ${given}${assetDir ? ` here or in ${assetDir}` : ''}`);
}

const ModelFile = /\.(fbx|gltf|glb|obj|dae|blend|stl|ply)$/i;

/** Model folders under root: those with an info/ folder or a model file in them. */
function modelFolders(root) {
  const found = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === 'keys') continue;
    const dir = path.join(root, entry.name);
    const inside = readdirSync(dir, { withFileTypes: true });
    if (inside.some((e) => (e.isDirectory() && e.name === 'info') || (e.isFile() && ModelFile.test(e.name)))) {
      found.push(dir);
    }
    else found.push(...modelFolders(dir));
  }
  return found;
}

/** What's missing from a model folder's licence info, or null. */
function missingInfo(folder) {
  const has = (...names) => names.some((n) => existsSync(path.join(folder, 'info', n)));
  if (!has('licence.txt', 'license.txt', 'credits.txt')) return 'no info/licence.txt';
  if (!has('url.txt')) return 'no info/url.txt';
  return null;
}

function newestFile(dir, skip) {
  let newest = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== skip) newest = Math.max(newest, newestFile(p));
    }
    else newest = Math.max(newest, statSync(p).mtimeMs);
  }
  return newest;
}

function upToDate(folder) {
  const out = path.join(folder, 'converted', `${path.basename(folder)}.glb`);
  return existsSync(out) && statSync(out).mtimeMs > newestFile(folder, 'converted');
}

let folders;
if (positionals.length) {
  folders = positionals.map(resolveFolder);
}
else {
  if (!assetDir) {
    console.error('Name a model folder, or set OPENNOVA_ASSET_DIR to convert everything in it.');
    process.exit(1);
  }
  folders = modelFolders(assetDir).filter((f) => {
    if (values.force || !upToDate(f)) return true;
    console.log(`Up to date: ${path.relative(assetDir, f)}`);
    return false;
  });
}

const blender = findBlender();
let failed = 0;
for (const folder of folders) {
  // No model is used without its licence: see README.md, "Models and other art".
  const missing = missingInfo(folder);
  if (missing) {
    console.error(`Not converting ${folder}: ${missing}. Save the licence and the page it `
      + 'came from there first.');
    failed++;
    continue;
  }
  const settingsFile = path.join(folder, 'info', 'convert.json');
  const saved = existsSync(settingsFile) ? JSON.parse(readFileSync(settingsFile, 'utf8')) : {};
  const extra = [
    '--max-texture', String(values['max-texture'] ?? saved.maxTexture ?? 2048),
    '--turn', String(values.turn ?? saved.turn ?? 0),
  ];
  if (values['z-up'] ?? saved.zUp) extra.push('--z-up');
  if (values.jpeg ?? saved.jpeg) extra.push('--jpeg');
  const result = spawnSync(blender, [
    '--background', '--factory-startup', '--python-exit-code', '1',
    '--python', script, '--', folder, ...extra,
  ], { encoding: 'utf8' });
  if (result.error) {
    console.error(`Couldn't run Blender (${blender}): ${result.error.message}`);
    console.error('Install Blender 4.2 or newer, or set BLENDER to its program file.');
    process.exit(1);
  }
  // Show our script's lines, not Blender's start-up chatter.
  const lines = `${result.stdout}${result.stderr}`.split(/\r?\n/);
  const ours = lines.filter((l) => /^(Converting|Wrote|ERROR|Error|Traceback| {2})/.test(l)
    && !/ASCII FBX files are not supported/.test(l));
  console.log(ours.join('\n'));
  if (result.status !== 0) failed++;
}
if (failed) {
  console.error(`${failed} of ${folders.length} conversions failed`);
  process.exit(1);
}
