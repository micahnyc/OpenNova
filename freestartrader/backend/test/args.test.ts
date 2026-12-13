import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseBackendArgs } from '@common/backend';

test('OpenSpace\'s command line and a game\'s own options are both understood', () => {
  const a = parseBackendArgs([
    '--directories', '["gui","C:/ui"]', '--redirect', 'gui', '--http-port', '4700',
    '--ws-address', 'localhost', '--ws-port', '4682', '--auto-close', '--local',
    '--data', 'C:/some/data', '--saves', 'C:/some/saves',
  ]);
  assert.deepEqual(a.directories, ['gui', 'C:/ui']);
  assert.equal(a.httpPort, 4700);
  assert.equal(a.autoClose && a.local, true);
  assert.equal(a.engine, true);
  assert.equal(a.extra['data'], 'C:/some/data');
  assert.equal(a.extra['saves'], 'C:/some/saves');
});

test('defaults hold without any options', () => {
  const a = parseBackendArgs([]);
  assert.equal(a.httpPort, 7720);
  assert.equal(a.local, false);
  assert.equal(a.engine, false);
  assert.equal(a.extra['data'], undefined);
});

test('a backend started by hand drives OpenSpace only when asked', () => {
  assert.equal(parseBackendArgs(['--http-port', '7721', '--local']).engine, false);
  assert.equal(parseBackendArgs(['--engine']).engine, true);
});
