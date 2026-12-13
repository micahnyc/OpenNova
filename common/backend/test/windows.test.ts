import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parseWindowLayout, readWindowLayout } from '../src/index.ts';

const windowsDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'config', 'windows',
);

test('no layout file is OpenSpace\'s single window', () => {
  assert.deepEqual(readWindowLayout(''), { separateGui: false, clusterAddress: null });
});

test('our layouts give the UI a window of its own, on one computer', () => {
  for (const name of ['two-monitors.json', 'two-windows.json']) {
    assert.deepEqual(
      readWindowLayout(path.join(windowsDir, name)),
      { separateGui: true, clusterAddress: null },
      name,
    );
  }
});

test('a cluster names its master by serveraddress', () => {
  const layout = parseWindowLayout({
    serveraddress: '10.0.0.5',
    nodes: [{ windows: [{ tags: ['GUI'] }] }, { windows: [{}] }],
  });
  assert.deepEqual(layout, { separateGui: true, clusterAddress: '10.0.0.5' });
  assert.equal(parseWindowLayout({ serveraddress: '127.0.0.1' }).clusterAddress, null);
});
