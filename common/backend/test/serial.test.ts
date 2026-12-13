import assert from 'node:assert/strict';
import { test } from 'node:test';
import { oneAtATime } from '../src/index.ts';

test('calls during a run are combined into one more, never overlapping', async () => {
  let active = 0;
  let runs = 0;
  const release: (() => void)[] = [];
  const sync = oneAtATime(async () => {
    assert.equal(++active, 1);
    runs++;
    await new Promise<void>((resolve) => release.push(resolve));
    active--;
  });
  const done = sync();
  sync();
  sync();
  assert.equal(runs, 1);
  release.shift()!();
  await new Promise(setImmediate);
  assert.equal(runs, 2);
  release.shift()!();
  await done;
  assert.equal(runs, 2);
});

test('a failed run does not stop later ones', async () => {
  let runs = 0;
  const sync = oneAtATime(async () => {
    if (++runs === 1) throw new Error('no');
  });
  await assert.rejects(sync());
  await sync();
  assert.equal(runs, 2);
});
