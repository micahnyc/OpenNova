import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import {
  arrivalZone, bvFromTemperature, generatedZone, planetZoneId, zonesOfSystem, DefaultGalaxy, deepSpaceDistance, eclipticPosition,
  EclipticToGalactic, galacticMetres, lightYearsBetween, MetresPerAu, MetresPerLightYear,
  parseCsv, revealedSystems, starZoneId, systemOfZone, systemsFromExoplanetCsv,
  systemsInRange, temperatureFromBv, zoneById,
} from '@freestartrader/shared';
import { loadGalaxy } from '../src/content.ts';
import { jump, jumpToSystem, newGame, undock } from '../src/game/rules.ts';
import { loadSolOrbits } from '../src/content.ts';
import { orbitFrame, planetNodes, starColour, starNodes } from '../src/starSystemNodes.ts';
import { mapBodies, zoneBody } from '../src/systemMap.ts';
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
  const b = proxima.planets.find((p) => p.name === 'Proxima Cen b');
  assert.ok(b && b.period! > 11 && b.period! < 11.3 && b.semiMajorAxis! < 0.05, JSON.stringify(b));
  assert.ok(proxima.radius! > 0.1 && proxima.radius! < 0.2);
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
    assert.ok(Math.abs(temperatureFromBv(bv) - kelvin) < 1e-6);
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
  const header = 'hostname,ra,dec,sy_dist,st_spectype,st_teff,st_rad,st_lum,sy_vmag,pl_name,'
    + 'pl_letter,pl_orbper,pl_orbsmax,pl_orbeccen,pl_orbincl,pl_rade';
  const csv = `${header}\nGJ 1,0,0,1,,,,,,GJ 1 b,b,,,,,\nGJ-1,0,0,1,,,,,,GJ-1 b,b,,,,,\n`;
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

test('the ecliptic-to-galactic matrix is the one frames.asset gives OpenSpace', async () => {
  const asset = await readFile(
    new URL('../../../common/assets/solarsystem/frames.asset', import.meta.url), 'utf8',
  );
  const block = /local EclipticToGalactic = \{([^}]*)\}/.exec(asset)?.[1];
  assert.ok(block);
  const columns = block.split(',').map(Number);
  assert.equal(columns.length, 9);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) assert.equal(EclipticToGalactic[r]![c], columns[c * 3 + r]);
  }
  // Rotating keeps distances.
  const proxima = byId('proxima-cen');
  const metres = Math.hypot(...galacticMetres(proxima));
  assert.ok(Math.abs(metres / MetresPerLightYear - proxima.distance) < 1e-6);
});

test('a system without zones of its own has a deep-space zone near its star', () => {
  const proxima = byId('proxima-cen');
  const zone = starZoneId(proxima.id);
  assert.equal(arrivalZone(data, proxima.id), zone);
  assert.equal(systemOfZone(data, zone), proxima.id);
  assert.equal(zoneById(data, zone, proxima)?.name, 'Deep space, Proxima Cen');
  // Sol's arrival is its first zone with a station.
  assert.equal(arrivalZone(data, 'sol'), 'earth-orbit');
  // A red dwarf's zone is much closer in than 1 AU, and a Sun-like star's about 1 AU.
  assert.ok(deepSpaceDistance(proxima) < 0.2 * MetresPerAu);
  assert.ok(Math.abs(deepSpaceDistance(byId('sol')) / MetresPerAu - 1) < 1e-9);
});

test('jumping to another star system and back', () => {
  let s = newGame(data, Start, data.races[0]!.id);
  assert.equal(jumpToSystem(s, data, systems, 'proxima-cen').ok, false, 'not while docked');
  s = ok(undock(s, data));

  const far = systems.find((x) => x.distance > range + 1)!;
  const tooFar = jumpToSystem(s, data, systems, far.id);
  assert.ok(!tooFar.ok && /ly away/.test(tooFar.error));
  assert.equal(jumpToSystem(s, data, systems, 'sol').ok, false, 'already there');
  assert.equal(jumpToSystem(s, data, systems, 'nowhere').ok, false);

  s = ok(jumpToSystem(s, data, systems, 'proxima-cen'));
  assert.equal(s.zone, starZoneId('proxima-cen'));
  assert.deepEqual(s.visitedSystems, ['sol', 'proxima-cen']);
  assert.deepEqual([s.ship.x, s.ship.y, s.ship.heading], [0, 0, Math.PI]);
  // In-system jumps don't cross between stars.
  assert.equal(jump(s, data, systems, 'lunar-orbit').ok, false);

  // Round a planet of the system, and back to deep space.
  const b = planetZoneId('proxima-cen', 'b');
  s = ok(jump(s, data, systems, b));
  assert.equal(s.zone, b);
  const radius = zoneById(data, b, byId('proxima-cen'))!.bodyRadius;
  assert.ok(s.ship.x > radius, 'arrives clear of the planet');
  s = ok(jump(s, data, systems, starZoneId('proxima-cen')));
  assert.deepEqual([s.ship.x, s.ship.y], [0, 0]);

  s = ok(jumpToSystem(s, data, systems, 'sol'));
  assert.equal(s.zone, 'earth-orbit');
  assert.deepEqual(s.visitedSystems, ['sol', 'proxima-cen'], 'Sol is not visited twice');
});

function ok(result: ReturnType<typeof jump>) {
  assert.ok(result.ok, result.ok ? '' : result.error);
  return result.state;
}

test("a system's zones: deep space and each planet with an orbit; Sol's from game.json", () => {
  const proxima = byId('proxima-cen');
  const zones = zonesOfSystem(data, proxima).map((z) => z.id);
  assert.deepEqual(zones.slice(0, 1), [starZoneId('proxima-cen')]);
  assert.ok(zones.includes(planetZoneId('proxima-cen', 'b')));
  assert.deepEqual(generatedZone(planetZoneId('gj-1002', 'b')), { system: 'gj-1002', planet: 'b' });
  assert.deepEqual(zonesOfSystem(data, byId('sol')).map((z) => z.id), data.zones.map((z) => z.id));
});

test("a system's scene nodes: the star and its glare, and a planet only when asked for", () => {
  const proxima = byId('proxima-cen');
  const star = starNodes(proxima, 'Sys', 'Star', 'Orbits', { glareTexture: 'halo.png', colour: [1, 0.5, 0.3] }) as
    { Identifier: string; Parent: string; Renderable?: { Type: string } }[];
  assert.deepEqual(star.map((n) => [n.Identifier, n.Parent]), [['Star', 'Sys'], ['Star_Glare', 'Star'], ['Orbits', 'Sys']]);
  const planet = planetNodes(proxima, 'b', 'Orbits', 'Star') as
    { Identifier: string; Parent: string; Transform: { Translation?: { SemiMajorAxis: number; Period: number } } }[];
  assert.deepEqual(planet.map((n) => n.Parent), ['Orbits', planet[0]!.Identifier]);
  // Proxima b: about 0.0485 AU (km here) and 11.2 days (seconds here).
  assert.ok(Math.abs(planet[0]!.Transform.Translation!.SemiMajorAxis - 7.26e6) < 0.1e6);
  assert.ok(Math.abs(planet[0]!.Transform.Translation!.Period / 86400 - 11.19) < 0.1);
  assert.deepEqual(planetNodes(proxima, 'zz', 'Orbits', 'Star'), []);
});

test('the system map shows every zone of the system on a body', async () => {
  const sol = await loadSolOrbits(new URL('../../../common/assets/solarsystem/orbits.asset', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
  assert.equal(sol.planets.length, 8);
  assert.ok(Math.abs(sol.planets.find((p) => p.name === 'Earth')!.orbit.semiMajorAxis - 1) < 0.001);
  assert.ok(Math.abs(sol.moon.semiMajorAxis - 0.00257) < 0.0001);
  for (const system of [byId('sol'), byId('proxima-cen'), byId('gj-876')]) {
    const bodies = mapBodies(system, [1, 1, 1], sol);
    for (const zone of zonesOfSystem(data, system)) assert.ok(zoneBody(zone, bodies), `${zone.id} has no body`);
  }
});

test('the orbit frame is a rotation whose z points from the star at the Sun', () => {
  const tau = byId('tau-cet');
  const m = orbitFrame(tau);
  const col = (i: number) => m.slice(i * 3, i * 3 + 3);
  for (let i = 0; i < 3; i++) {
    assert.ok(Math.abs(Math.hypot(...col(i)) - 1) < 1e-9);
    for (let j = i + 1; j < 3; j++) {
      const d = col(i).reduce((sum, v, k) => sum + v * col(j)[k]!, 0);
      assert.ok(Math.abs(d) < 1e-9);
    }
  }
  const toSun = tau.position.map((v) => -v / tau.distance);
  for (let k = 0; k < 3; k++) assert.ok(Math.abs(col(2)[k]! - toSun[k]!) < 1e-9);
});

test('star colours come from the B-V colour map, the reddest capped', () => {
  const cmap = '# comment\n3\n0 0 1 1\n1 1 1 1\n1 0 0 1\n';
  assert.deepEqual(starColour(cmap, -0.4), [0, 0, 1]);
  assert.deepEqual(starColour(cmap, 0.8), [1, 1, 1]);
  assert.deepEqual(starColour(cmap, 5), [1, 0, 0]);
  assert.deepEqual(starColour('', 1), [1, 1, 1]);
});
