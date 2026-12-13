import assert from 'node:assert/strict';
import { test } from 'node:test';
import { matchingEntry, speckPositions } from '../src/starCatalogue.ts';

const Speck = [
  '# A star file',
  'datavar 0 color',
  'texturevar 4',
  '',
  '0 0 0 0.65 1 4.83',
  '  -4.05146409 7.25690499 -7.36153668 0.85 0.58 5.65 # HD 3651',
  '-5.03586889 7.85122305 -7.30171271 0 0 11.64',
  '1.5e1 not-a-number 3',
].join('\r\n');

test('speckPositions reads the entries in order and skips everything else', () => {
  assert.deepEqual(
    Array.from(speckPositions(Speck)),
    [0, 0, 0, -4.05146409, 7.25690499, -7.36153668, -5.03586889, 7.85122305, -7.30171271],
  );
});

test('matchingEntry finds the star in the same direction at about the same distance', () => {
  const positions = speckPositions(Speck);
  // Where the game puts HD 3651: about 0.03 pc from the catalogue's copy, a few arcseconds
  // off in direction.
  assert.equal(matchingEntry(positions, [-4.062, 7.277, -7.382]), 1);
  // 30% farther, the same direction: the distances disagree, but it's the same star.
  assert.equal(matchingEntry(positions, [-4.05146409 * 1.3, 7.25690499 * 1.3, -7.36153668 * 1.3]), 1);
});

test('matchingEntry finds nothing in another direction or at another distance', () => {
  const positions = speckPositions(Speck);
  // Entry 2 is about 1 pc from HD 3651, but some degrees off: a point a minute of arc
  // from it matches it, one three minutes off matches nothing.
  const [x, y, z] = [-5.03586889, 7.85122305, -7.30171271];
  const off = (arcmin: number) => {
    const a = (arcmin / 60) * (Math.PI / 180);
    // Turn round the z axis.
    return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z] as const;
  };
  assert.equal(matchingEntry(positions, off(1)), 2);
  assert.equal(matchingEntry(positions, off(3)), null);
  // The right direction, but twice as far.
  assert.equal(matchingEntry(positions, [-8.10292818, 14.51380998, -14.72307336]), null);
  // The Sun, and an empty catalogue.
  assert.equal(matchingEntry(positions, [0, 0, 0]), null);
  assert.equal(matchingEntry(new Float64Array(), [1, 2, 3]), null);
});
