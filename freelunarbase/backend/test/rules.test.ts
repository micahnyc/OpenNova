import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { GameData } from '../src/game/rules.ts';
import { newGame as newGameAt, placeModule, removeModule, step as stepBy } from '../src/game/rules.ts';
import type { GameState } from '@freelunarbase/shared';

const Start = new Date('2026-12-17T16:00:00Z');
const newGame = (d: GameData) => newGameAt(d, Start);
// One simulated day.
const step = (s: GameState, d: GameData) =>
  stepBy(s, d, 1, new Date(Date.parse(s.time) + 86400000));

const data: GameData = {
  startingCredits: 5000,
  startingAir: 50,
  baseAirCapacity: 100,
  modules: [
    { id: 'solar', name: 'Solar', description: '', cost: 500, power: 6, air: 0, income: 0 },
    { id: 'hab', name: 'Hab', description: '', cost: 1000, power: -2, air: -2, income: 25 },
    { id: 'o2', name: 'O2', description: '', cost: 1000, power: -4, air: 3, income: -5 },
  ],
};

function place(state = newGame(data), type: string, id = type) {
  const result = placeModule(state, data, type, 0, 0, id);
  assert.ok(result.ok, result.ok ? '' : result.error);
  return result.state;
}

test('placing a module costs credits', () => {
  const state = place(undefined, 'solar');
  assert.equal(state.credits, 4500);
  assert.equal(state.modules.length, 1);
});

test('placing fails without enough credits', () => {
  const result = placeModule({ ...newGame(data), credits: 10 }, data, 'hab', 0, 0, 'x');
  assert.equal(result.ok, false);
});

test('placing rejects unknown types and bad coordinates', () => {
  assert.equal(placeModule(newGame(data), data, 'nope', 0, 0, 'x').ok, false);
  assert.equal(placeModule(newGame(data), data, 'solar', 91, 0, 'x').ok, false);
  assert.equal(placeModule(newGame(data), data, 'solar', 0, -181, 'x').ok, false);
});

test('a powered base produces air and income', () => {
  let state = place(undefined, 'solar', 's1');
  state = place(state, 'solar', 's2');
  state = place(state, 'hab');
  state = place(state, 'o2');
  const before = state;
  state = step(state, data);
  assert.equal(state.powerProduced, 12);
  assert.equal(state.powerUsed, 6);
  assert.equal(state.air, before.air + 1);
  assert.equal(state.credits, before.credits + 20);
  assert.equal(state.status, 'ok');
});

test('a power shortage takes the newest consumers offline first', () => {
  // 6 power produced; 2 + 2 + 4 wanted.
  let state = place(undefined, 'solar');
  state = place(state, 'hab', 'hab1');
  state = place(state, 'hab', 'hab2');
  state = place(state, 'o2');
  state = step(state, data);
  const online = Object.fromEntries(state.modules.map((m) => [m.id, m.online]));
  assert.deepEqual(online, { solar: true, hab1: true, hab2: true, o2: false });
  assert.equal(state.powerUsed, 4);
  assert.equal(state.status, 'power-shortage');
  // Both crews still breathe while the oxygen plant is offline.
  assert.equal(state.air, 46);
});

test('the base fails when the air runs out', () => {
  let state = place({ ...newGame(data), air: 3 }, 'hab');
  state = step(state, data);
  assert.equal(state.status, 'low-air');
  state = step(state, data);
  assert.equal(state.air, 0);
  assert.equal(state.status, 'failed');
  assert.equal(step(state, data), state);
});

test('air never exceeds capacity', () => {
  let state = place({ ...newGame(data), air: 99 }, 'solar');
  state = place(state, 'o2');
  state = step(state, data);
  assert.equal(state.air, 100);
});

test('removing a module restores power to others', () => {
  let state = place(undefined, 'solar');
  state = place(state, 'o2', 'o2a');
  state = place(state, 'o2', 'o2b');
  assert.equal(state.modules.find((m) => m.id === 'o2b')!.online, false);
  const result = removeModule(state, data, 'o2a');
  assert.ok(result.ok);
  assert.equal(result.state.modules.find((m) => m.id === 'o2b')!.online, true);
});

test('steps advance simulated time and scale with elapsed days', () => {
  let state = place(undefined, 'solar');
  state = place(state, 'hab');
  const half = stepBy(state, data, 0.5, new Date('2026-12-18T04:00:00Z'));
  assert.equal(half.time, '2026-12-18T04:00:00.000Z');
  assert.equal(half.elapsedDays, 0.5);
  assert.equal(half.air, state.air - 1);
  assert.equal(half.credits, state.credits + 12.5);
});
