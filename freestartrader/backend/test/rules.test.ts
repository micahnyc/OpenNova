import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { GameState } from '@freestartrader/shared';
import { cargoUsed } from '@freestartrader/shared';
import {
  ArrivalDistance, buy, dock, jump, newGame, sell, situation, undock,
} from '../src/game/rules.ts';
import { data, Start } from './data.ts';

function ok(result: ReturnType<typeof buy>): GameState {
  assert.ok(result.ok, result.ok ? '' : result.error);
  return result.state;
}

test('a new game starts docked at the start station with starting credits', () => {
  const s = newGame(data, Start);
  assert.equal(s.docked, 'meridian');
  assert.equal(s.zone, 'earth-orbit');
  assert.equal(s.credits, data.startingCredits);
});

test('buying spends credits and fills the hold', () => {
  const s = ok(buy(newGame(data, Start), data, 'water', 5));
  assert.equal(s.credits, 1000 - 5 * 120);
  assert.equal(s.cargo['water'], 5);
});

test('buying is limited by credits and cargo space', () => {
  const s = newGame(data, Start);
  assert.equal(buy(s, data, 'water', 9).ok, false);
  assert.equal(buy({ ...s, credits: 1e6 }, data, 'water', data.ship.cargoCapacity + 1).ok, false);
  assert.equal(buy(s, data, 'water', 0).ok, false);
  assert.equal(buy(s, data, 'water', 1.5).ok, false);
  assert.equal(buy(s, data, 'gold', 1).ok, false);
});

test('selling pays the station\'s price and empties the hold', () => {
  let s = ok(buy(newGame(data, Start), data, 'water', 5));
  assert.equal(sell(s, data, 'water', 6).ok, false);
  s = ok(sell(s, data, 'water', 5));
  assert.equal(s.credits, 1000 - 5 * 120 + 5 * 100);
  assert.equal(cargoUsed(s), 0);
  assert.deepEqual(s.cargo, {});
});

test('trading needs a docked ship', () => {
  const s = ok(undock(newGame(data, Start), data));
  assert.equal(buy(s, data, 'water', 1).ok, false);
});

test('undocking leaves the ship outside docking range, at rest', () => {
  const s = ok(undock(newGame(data, Start), data));
  assert.equal(s.docked, null);
  assert.equal(situation(s, data).dockable, null);
  assert.ok(situation(s, data).nearest!.distance > data.dockingRange);
});

test('docking needs the ship close and slow', () => {
  const out = ok(undock(newGame(data, Start), data));
  assert.equal(dock(out, data).ok, false);
  const [sx, sy] = data.stations[0]!.position;
  const close = { ...out, ship: { ...out.ship, x: sx + 100, y: sy } };
  assert.equal(situation(close, data).dockable, 'meridian');
  assert.equal(dock({ ...close, ship: { ...close.ship, vx: 500 } }, data).ok, false);
  assert.equal(ok(dock(close, data)).docked, 'meridian');
});

test('a full trade run: buy at Earth, jump to the Moon, sell for a profit', () => {
  let s = ok(buy(newGame(data, Start), data, 'water', 8));
  assert.equal(jump(s, data, [], 'lunar-orbit').ok, false, 'cannot jump while docked');
  s = ok(undock(s, data));
  s = ok(jump(s, data, [], 'lunar-orbit'));
  assert.equal(s.zone, 'lunar-orbit');
  const near = situation(s, data).nearest!;
  assert.equal(near.station, 'highland');
  assert.ok(Math.abs(near.distance - ArrivalDistance) < 1e-6);
  const [hx, hy] = data.stations[1]!.position;
  s = ok(dock({ ...s, ship: { ...s.ship, x: hx, y: hy } }, data));
  s = ok(sell(s, data, 'water', 8));
  assert.equal(s.credits, 1000 - 8 * 120 + 8 * 230);
});
