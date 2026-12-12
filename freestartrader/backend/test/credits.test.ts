import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { creditProblems } from '@common/backend';

const gameRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

test('every model from outside the repository has a credit we may share', () => {
  assert.deepEqual(creditProblems(path.join(gameRoot, 'data'), gameRoot), []);
});
