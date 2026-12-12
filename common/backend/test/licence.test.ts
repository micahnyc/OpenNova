import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { findModel, ModelLibrary } from '../src/assets.js';
import { creditProblems } from '../src/credits.js';
import { auditAssetFolder, creditFromInfo } from '../src/licence.js';

const Sketchfab = '"Ship One" (https://skfb.ly/abc) by Some Artist is licensed under Creative '
  + 'Commons Attribution (http://creativecommons.org/licenses/by/4.0/).';
const NonCommercial = '"Ship Two" (https://skfb.ly/def) by Someone is licensed under Creative '
  + 'Commons Attribution-NonCommercial (http://creativecommons.org/licenses/by-nc/4.0/).';
const CGTrader = 'Royalty Free License\n\nRoyalty Free License allows you to use the product ... '
  + 'You can use it as long as it is incorporated into the product and the 3rd party cannot ...';

/** A shared folder with one model folder per entry: [licence.txt, url.txt] or null. */
function sharedFolder(models: Record<string, [string, string] | null>): string {
  const root = mkdtempSync(path.join(tmpdir(), 'opennova-shared-'));
  for (const [name, info] of Object.entries(models)) {
    const folder = path.join(root, 'ships', name);
    mkdirSync(path.join(folder, 'converted'), { recursive: true });
    writeFileSync(path.join(folder, 'converted', `${name}.glb`), '');
    if (info) {
      mkdirSync(path.join(folder, 'info'));
      if (info[0]) writeFileSync(path.join(folder, 'info', 'licence.txt'), info[0]);
      if (info[1]) writeFileSync(path.join(folder, 'info', 'url.txt'), info[1]);
    }
  }
  return root;
}

test('creditFromInfo understands Sketchfab, CGTrader and nothing else', () => {
  const root = sharedFolder({
    cc: [Sketchfab, 'https://sketchfab.com/a'],
    nc: [NonCommercial, 'https://sketchfab.com/b'],
    cgt: [CGTrader, 'https://cgtrader.com/c'],
    nourl: [Sketchfab, ''],
    bare: null,
    odd: ['All rights reserved, ask me first', 'https://example.com'],
  });
  const at = (n: string) => creditFromInfo(`ships/${n}/converted/${n}.glb`, path.join(root, 'ships', n));

  const cc = at('cc').credit!;
  assert.equal(cc.license, 'CC-BY-4.0');
  assert.equal(cc.author, 'Some Artist');
  assert.equal(cc.redistributable, true);
  assert.match(cc.attribution, /"Ship One" by Some Artist, CC BY 4\.0/);

  assert.equal(at('nc').credit!.redistributable, false);
  const cgt = at('cgt').credit!;
  assert.equal(cgt.license, 'LicenseRef-CGTrader-Royalty-Free');
  assert.equal(cgt.packed, true);

  assert.match(at('nourl').problem!, /no info\/url\.txt/);
  assert.match(at('bare').problem!, /no info\/licence\.txt/);
  assert.equal(at('cgt').credit!.author, null);
  assert.match(at('odd').problem!, /isn't one the games know/);

  const audit = auditAssetFolder(root);
  assert.equal(audit.length, 6);
  assert.deepEqual(audit.filter((a) => a.problem).map((a) => path.basename(a.folder)).sort(),
    ['bare', 'nourl', 'odd']);
});

test('ModelLibrary uses shared models only with a credit that allows them', () => {
  const shared = sharedFolder({ a: null, b: null, c: null, d: null });
  const gameRoot = mkdtempSync(path.join(tmpdir(), 'opennova-game-'));
  mkdirSync(path.join(gameRoot, 'assets', 'models'), { recursive: true });
  writeFileSync(path.join(gameRoot, 'assets', 'models', 'ours.glb'), '');
  const credit = { title: null, author: null, source: null, licenseUrl: null, attribution: 'x' };
  const saved = process.env['OPENNOVA_ASSET_DIR'];
  process.env['OPENNOVA_ASSET_DIR'] = shared;
  try {
    const library = new ModelLibrary(gameRoot, [
      { ...credit, model: 'ships/a/converted/a.glb', license: 'CC-BY-4.0', redistributable: true },
      { ...credit, model: 'ships/b/converted/b.glb', license: 'CC-BY-NC-4.0', redistributable: false },
      { ...credit, model: 'ships/c/converted/c.glb', license: 'LicenseRef-CGTrader-Royalty-Free', redistributable: false, packed: true },
    ]);
    assert.equal(library.find('ours.glb'), path.join(gameRoot, 'assets', 'models', 'ours.glb'));
    assert.ok(library.find('ships/a/converted/a.glb'));
    assert.equal(library.find('ships/b/converted/b.glb'), undefined);
    assert.ok(library.find('ships/c/converted/c.glb'));
    assert.equal(library.find('ships/d/converted/d.glb'), undefined, 'no credit, not used');
  }
  finally {
    if (saved === undefined) delete process.env['OPENNOVA_ASSET_DIR'];
    else process.env['OPENNOVA_ASSET_DIR'] = saved;
  }
});

test('findModel finds a packed model under its .glb name', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'opennova-packed-'));
  mkdirSync(path.join(root, 'ships'));
  writeFileSync(path.join(root, 'ships', 'tug.glbpack'), '');
  assert.equal(findModel([root], 'ships/tug.glb'), path.join(root, 'ships', 'tug.glbpack'));
});

test('a packed model needs a placeholder of our own', () => {
  const gameRoot = mkdtempSync(path.join(tmpdir(), 'opennova-credits-'));
  const data = path.join(gameRoot, 'data');
  mkdirSync(path.join(gameRoot, 'assets', 'models'), { recursive: true });
  mkdirSync(data);
  writeFileSync(path.join(gameRoot, 'assets', 'models', 'ours.glb'), '');
  writeFileSync(path.join(data, 'game.json'), JSON.stringify({
    ship: { model: 'tug.glb', placeholder: { model: 'ours.glb' } },
    stations: [{ model: 'tug.glb' }],
  }));
  writeFileSync(path.join(data, 'credits.json'), JSON.stringify({ models: [{
    model: 'tug.glb', title: null, author: null, source: null, licenseUrl: null, attribution: 'x',
    license: 'LicenseRef-CGTrader-Royalty-Free', redistributable: false, packed: true,
  }] }));
  const problems = creditProblems(data, gameRoot);
  assert.equal(problems.length, 1);
  assert.match(problems[0]!, /tug\.glb ships packed, so it needs a placeholder/);
});
