import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  absoluteMagnitudeOf, EclipticToGalactic, LightYearsPerParsec, type StarSystem,
} from '@freestartrader/shared';
import { catalogueName, catalogueSystems, matchingEntry, readSpeck } from '../src/starCatalogue.ts';

const speckPositions = (text: string) => readSpeck(text).positions;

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

test('readSpeck reads the entries in order and skips everything else', () => {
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

test('readSpeck reads the data columns by their datavar names, and the comments', () => {
  const speck = readSpeck([
    'datavar 0 color',
    'datavar 1 lum',
    'datavar 2 absmag',
    '1 2 3 0.65 1 4.83 # HIP_1 | Somewhere',
    '4 5 6 1.5 0 13.2',
  ].join('\n'));
  assert.deepEqual(Array.from(speck.columns.get('color')!), [0.65, 1.5]);
  assert.deepEqual(Array.from(speck.columns.get('absmag')!), [4.83, 13.2]);
  assert.deepEqual(speck.comments, ['HIP_1 | Somewhere', '']);
});

test('catalogueName prefers a proper name, then the Gliese, HD and Hipparcos numbers', () => {
  assert.equal(
    catalogueName('HIP_32349 | 32349 | HD  48915; HD  48915A | GJ   244 A | alf CMa; alf CMa A | 9 CMa | Sirius'),
    'Sirius',
  );
  assert.equal(catalogueName("HIP_87937 | 87937 | 2MASS J17574849+0441405 | GJ 699 | Barnard's Star"), "Barnard's Star");
  assert.equal(catalogueName('HIP_54035 | 54035 | HD  95735 | WISEA J110319.67+355722.4 | GJ 411'), 'GJ 411');
  // A Greek letter and a constellation is a designation, not a name.
  assert.equal(catalogueName('HIP_5 | 5 | HD  10 | zet Vol'), 'HD 10');
  assert.equal(catalogueName('HIP_3 | 3 | 2MASS J00000118+3851334'), 'HIP 3');
  assert.equal(catalogueName(''), null);
});

/** A star at `galactic` (parsecs), as the game places it: light years on the ecliptic axes. */
function systemAt(id: string, galactic: [number, number, number]): StarSystem {
  const m = EclipticToGalactic;
  const position = [0, 1, 2].map((c) =>
    (m[0]![c]! * galactic[0] + m[1]![c]! * galactic[1] + m[2]![c]! * galactic[2]) * LightYearsPerParsec,
  ) as [number, number, number];
  return {
    id, name: id, position, distance: Math.hypot(...position), spectralType: null,
    temperature: 5000, absoluteMagnitude: 5, bv: 0.8, radius: 1, planets: [],
  };
}

test('catalogueSystems adds the stars near the Sun that are not systems already', () => {
  const speck = readSpeck([
    'datavar 0 color',
    'datavar 1 lum',
    'datavar 2 absmag',
    // 0: a planet system's star. 1: Sirius. 2: a red dwarf with no total light given.
    '3 4 0 0.8 0.6 5.4 # HIP_10 | Planet Host',
    '-1.769 -1.912 -0.407 0.009 25.84 1.45 # HIP_32349 | 32349 | Sirius',
    '1.52 0.913 0.444 1.57 0 13.23 # HIP_87937 | GJ 699',
    // 3: too far. 4: no name. 5: a name already taken. 6: the Sun.
    '200 0 0 0.6 1 4.8 # HIP_99 | Faraway',
    '0 2 2 0.6 1 4.8',
    '0 -3 1 0.6 1 4.8 # HIP_7 | Planet Host',
    '0 0 0 0.65 1 4.83 # Sun',
  ].join('\n'));
  const host = systemAt('planet-host', [3, 4, 0]);
  const systems = [host];
  const added = catalogueSystems(speck, systems, 500);

  assert.equal(host.catalogueIndex, 0);
  assert.deepEqual(added.map((s) => [s.id, s.catalogueIndex]), [['sirius', 1], ['gj-699', 2]]);
  const [sirius, dwarf] = added as [StarSystem, StarSystem];
  // Back on the galactic axes, where the catalogue has it.
  const back = systemAt('x', [-1.769, -1.912, -0.407]).position;
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(sirius.position[i]! - back[i]!) < 1e-9);
  assert.ok(Math.abs(sirius.distance - 8.6) < 0.05, `${sirius.distance}`);
  // Total light where given: 25.84 Suns. A hot white star about 1.7 Suns across.
  assert.ok(Math.abs(sirius.absoluteMagnitude - absoluteMagnitudeOf(25.84)) < 1e-9);
  assert.ok(sirius.temperature! > 9000 && sirius.temperature! < 10500, `${sirius.temperature}`);
  assert.ok(sirius.radius! > 1.5 && sirius.radius! < 2, `${sirius.radius}`);
  assert.deepEqual(sirius.planets, []);
  // Otherwise visible light: a cool star a fraction of the Sun's size.
  assert.equal(dwarf.absoluteMagnitude, 13.23);
  assert.ok(dwarf.temperature! < 4000 && dwarf.radius! < 0.2, `${dwarf.temperature} ${dwarf.radius}`);
});

test('catalogueSystems matches a system by its Hipparcos number when the positions disagree', () => {
  const speck = readSpeck('-1.054 -0.094 2.315 1.5 0.02 10.46 # HIP_54035 | 54035 | GJ 411');
  // Where the exoplanet table puts GJ 411: in the same direction, but twice as far.
  const gj411 = { ...systemAt('gj-411', [-2.35, -0.21, 5.16]), hip: 54035 };
  assert.deepEqual(catalogueSystems(speck, [gj411], 500), []);
  assert.equal(gj411.catalogueIndex, 0);
});
