import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  bvFromTemperature, DefaultGalaxy, eclipticPosition,
  lightYearsBetween, parseCsv, revealedSystems, systemOfZone, systemsFromExoplanetCsv,
  systemsInRange,
} from '@freestartrader/shared';
import { loadGalaxy } from '../src/content.ts';
import { newGame } from '../src/game/rules.ts';
import { data, dir, Start } from './data.ts';

const systems = await loadGalaxy(dir);
const byId = (id: string) => {
  const s = systems.find((x) => x.id === id);
  assert.ok(s, `no system "${id}"`);
  return s;
};
const range = data.galaxy?.jumpRange ?? DefaultGalaxy.jumpRange;

test('the galaxy has Sol and the exoplanet systems, nearest first, with unique ids', () => {
  assert.equal(systems[0]!.id, 'sol');
  assert.ok(systems.length > 1000);
  assert.equal(new Set(systems.map((s) => s.id)).size, systems.length);
  for (let i = 1; i < systems.length; i++) {
    assert.ok(systems[i]!.distance >= systems[i - 1]!.distance);
  }
});

test('Proxima Centauri is 4.2 light years away with its planets', () => {
  const proxima = byId('proxima-cen');
  assert.ok(Math.abs(proxima.distance - 4.24) < 0.01, `${proxima.distance}`);
  assert.ok(Math.abs(lightYearsBetween(proxima, byId('sol')) - proxima.distance) < 1e-9);
  assert.ok(proxima.planets.includes('Proxima Cen b'));
  // A red dwarf: much redder and dimmer than the Sun. Its magnitude comes from its total
  // light (the archive's luminosity), which counts the infrared most of it is in.
  assert.ok(proxima.bv > 1.4, `${proxima.bv}`);
  assert.ok(proxima.absoluteMagnitude > 11, `${proxima.absoluteMagnitude}`);
});

test('positions use the ecliptic axes', () => {
  // The vernal equinox is +x in both frames; the north celestial pole tilts toward +y.
  const equinox = eclipticPosition(0, 0, 10);
  assert.ok(Math.abs(equinox[0] - 10) < 1e-9 && Math.abs(equinox[2]) < 1e-9);
  const pole = eclipticPosition(0, 90, 1);
  assert.ok(Math.abs(pole[2] - Math.cos((23.4392911 * Math.PI) / 180)) < 1e-9);
  assert.ok(pole[1] > 0.39 && pole[1] < 0.4);
  // The galactic centre (RA 266.4, Dec -28.9) is galactic +x, which frames.asset's
  // ecliptic-to-galactic matrix puts at its first row.
  const centre = eclipticPosition(266.405, -28.936, 1);
  const expected = [-0.05487554, -0.9938214, -0.09647644];
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(centre[i]! - expected[i]!) < 0.01);
});

test('colour index matches the temperature OpenSpace turns it back into', () => {
  for (const kelvin of [3000, 5772, 10000]) {
    const bv = bvFromTemperature(kelvin);
    const back = 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62));
    assert.ok(Math.abs(back - kelvin) < 1e-6);
  }
  const sun = bvFromTemperature(5772);
  assert.ok(sun > 0.6 && sun < 0.7, `${sun}`);
});

test('CSV fields can hold quoted commas and quotes', () => {
  assert.deepEqual(parseCsv('a,"b, c","say ""hi"""\r\n1,,3\n'), [
    ['a', 'b, c', 'say "hi"'],
    ['1', '', '3'],
  ]);
});

test('a host name that only differs in punctuation from another is refused', () => {
  const header = 'hostname,ra,dec,sy_dist,st_spectype,st_teff,st_rad,st_lum,sy_vmag,pl_name';
  const csv = `${header}\nGJ 1,0,0,1,,,,,,GJ 1 b\nGJ-1,0,0,1,,,,,,GJ-1 b\n`;
  assert.throws(() => systemsFromExoplanetCsv(csv), /share the id/);
});

test('jump range and what the galaxy map reveals', () => {
  const sol = byId('sol');
  const near = systemsInRange(systems, sol, range);
  assert.ok(near.length > 0);
  assert.ok(near.every((s) => lightYearsBetween(s, sol) <= range && s !== sol));
  assert.equal(near[0]!.id, 'proxima-cen');

  const fromSol = revealedSystems(systems, ['sol'], range);
  assert.deepEqual(fromSol.map((s) => s.id).sort(), ['sol', ...near.map((s) => s.id)].sort());

  // Visiting a system reveals the systems around it too.
  const far = near.at(-1)!;
  const more = revealedSystems(systems, ['sol', far.id], range);
  assert.ok(more.length > fromSol.length);
  assert.ok(fromSol.every((s) => more.includes(s)));
});

test('every zone is in a known star system, and a new game has visited the first', () => {
  for (const z of data.zones) byId(systemOfZone(data, z.id));
  const state = newGame(data, Start, data.races[0]!.id);
  assert.deepEqual(state.visitedSystems, [systemOfZone(data, state.zone)]);
});
