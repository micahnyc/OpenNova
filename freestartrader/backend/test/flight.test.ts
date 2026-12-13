import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ShipMotion } from '@freestartrader/shared';
import { MinAltitude, NoControls, speedOf, stepFlight } from '@freestartrader/shared';
import { data } from './data.ts';

const ship = data.ship;
const R = 6_378_137;
const at = (x: number, y: number, heading = 0): ShipMotion => ({ x, y, vx: 0, vy: 0, heading });

test('a ship with no controls drifts', () => {
  const m = stepFlight({ ...at(R * 2, 0), vx: 10 }, NoControls, ship, 2, R);
  assert.equal(m.x, R * 2 + 20);
  assert.equal(m.vx, 10);
});

test('thrust accelerates along the heading', () => {
  const m = stepFlight(at(R * 2, 0, Math.PI / 2), { ...NoControls, thrust: true }, ship, 1, R);
  assert.ok(Math.abs(m.vx) < 1e-9);
  assert.equal(m.vy, ship.thrust);
});

test('turning left increases the heading at the turn rate', () => {
  const m = stepFlight(at(R * 2, 0, 0), { ...NoControls, left: true }, ship, 0.5, R);
  assert.ok(Math.abs(m.heading - (ship.turnRate * Math.PI / 180) * 0.5) < 1e-9);
});

test('speed is capped at the ship\'s top speed', () => {
  let m = at(R * 2, 0);
  for (let i = 0; i < 100; i++) m = stepFlight(m, { ...NoControls, thrust: true }, ship, 1, R);
  assert.ok(Math.abs(speedOf(m) - ship.maxSpeed) < 1e-6);
});

test('braking stops the ship without reversing it', () => {
  let m: ShipMotion = { ...at(R * 2, 0), vx: 100, vy: 0 };
  for (let i = 0; i < 10; i++) m = stepFlight(m, { ...NoControls, brake: true }, ship, 1, R);
  assert.equal(speedOf(m), 0);
});

test('a ship cannot fly into the planet', () => {
  const m = stepFlight({ ...at(R + MinAltitude + 10, 0), vx: -5000 }, NoControls, ship, 1, R);
  assert.ok(Math.abs(Math.hypot(m.x, m.y) - (R + MinAltitude)) < 1e-6);
  assert.ok(m.vx >= 0);
});

test('in deep space, with no body, nothing pushes the ship from the zone centre', () => {
  const m = stepFlight(at(0, 0), NoControls, ship, 1, 0);
  assert.deepEqual([m.x, m.y], [0, 0]);
  const nudged = stepFlight(at(10, 0), NoControls, ship, 1, 0);
  assert.deepEqual([nudged.x, nudged.y], [10, 0]);
});
