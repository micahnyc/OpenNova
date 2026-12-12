import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { findModel } from '../src/assets.js';
import { creditProblems } from '../src/credits.js';

test('findModel looks in each root in order and stays inside them', () => {
  const base = mkdtempSync(path.join(tmpdir(), 'opennova-assets-'));
  const shared = path.join(base, 'shared');
  const own = path.join(base, 'own');
  mkdirSync(path.join(shared, 'ships', 'converted'), { recursive: true });
  mkdirSync(own);
  writeFileSync(path.join(shared, 'ships', 'converted', 'a.glb'), '');
  writeFileSync(path.join(shared, 'both.glb'), '');
  writeFileSync(path.join(own, 'both.glb'), '');
  writeFileSync(path.join(own, 'placeholder.glb'), '');
  writeFileSync(path.join(base, 'outside.glb'), '');
  const roots = [shared, own];

  assert.equal(findModel(roots, 'ships/converted/a.glb'), path.join(shared, 'ships', 'converted', 'a.glb'));
  assert.equal(findModel(roots, 'both.glb'), path.join(shared, 'both.glb'));
  assert.equal(findModel(roots, 'placeholder.glb'), path.join(own, 'placeholder.glb'));
  assert.equal(findModel(roots, 'missing.glb'), undefined);
  assert.equal(findModel(roots, '../outside.glb'), undefined);
  assert.equal(findModel(roots, 'ships'), undefined);
});

test('creditProblems wants a shareable credit for every outside model', () => {
  const gameRoot = mkdtempSync(path.join(tmpdir(), 'opennova-credits-'));
  const data = path.join(gameRoot, 'data');
  mkdirSync(path.join(gameRoot, 'assets', 'models'), { recursive: true });
  mkdirSync(data);
  writeFileSync(path.join(gameRoot, 'assets', 'models', 'ours.glb'), '');
  writeFileSync(path.join(data, 'game.json'), JSON.stringify({
    ship: { model: 'ships/a.glb', placeholder: { model: 'ours.glb' } },
    stations: [{ model: 'ships/b.glb' }, { model: 'ships/c.glb' }],
  }));
  const credit = { title: null, author: null, source: null, licenseUrl: null, attribution: 'x' };
  writeFileSync(path.join(data, 'credits.json'), JSON.stringify({ models: [
    { ...credit, model: 'ships/a.glb', license: 'CC-BY-4.0', redistributable: true },
    { ...credit, model: 'ships/b.glb', license: 'LicenseRef-Royalty-Free', redistributable: false },
  ] }));

  const problems = creditProblems(data, gameRoot);
  assert.equal(problems.length, 2);
  assert.match(problems[0]!, /ships\/b\.glb is under LicenseRef-Royalty-Free/);
  assert.match(problems[1]!, /ships\/c\.glb has no credit/);
});
