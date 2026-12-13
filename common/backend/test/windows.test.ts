import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  DefaultWindowLayout, layoutIdIn, listWindowLayouts, parseWindowLayout, readWindowLayout,
} from '../src/index.ts';

const windowsDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'config', 'windows',
);

test('no layout file is OpenSpace\'s single window', () => {
  assert.deepEqual(readWindowLayout(''), { file: null, separateGui: false, clusterAddress: null });
});

test('our layouts give the UI a window of its own, on one computer', () => {
  for (const name of ['two-monitors', 'two-windows']) {
    const file = path.join(windowsDir, `${name}.json`);
    assert.deepEqual(readWindowLayout(file), { file, separateGui: true, clusterAddress: null }, name);
    assert.equal(layoutIdIn(windowsDir, file), name);
  }
  for (const name of ['fullscreen', 'window']) {
    assert.equal(readWindowLayout(path.join(windowsDir, `${name}.json`)).separateGui, false, name);
  }
});

test('the layouts to pick from have names, and include the default', () => {
  const layouts = listWindowLayouts(windowsDir);
  assert.ok(layouts.some((l) => l.id === DefaultWindowLayout));
  for (const l of layouts) assert.ok(l.name && l.description, l.id);
  assert.equal(layoutIdIn(windowsDir, path.join(windowsDir, '..', 'cluster.json')), null);
});

test('a cluster names its master by serveraddress', () => {
  const layout = parseWindowLayout({
    serveraddress: '10.0.0.5',
    nodes: [{ windows: [{ tags: ['GUI'] }] }, { windows: [{}] }],
  });
  assert.deepEqual(layout, { separateGui: true, clusterAddress: '10.0.0.5' });
  assert.equal(parseWindowLayout({ serveraddress: '127.0.0.1' }).clusterAddress, null);
});
