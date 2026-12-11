// What the player's race changes. Races are data (data/races.json): a set of modifiers
// on dials the game already has, so adding one needs no code.

import type { GameData, GameState, MarketPrice, Race, ShipType, Station } from './index.js';

export function raceById(data: GameData, id: string | null): Race | undefined {
  return data.races.find((r) => r.id === id);
}

/** The ship as the race flies it. */
export function shipFor(data: GameData, race: string | null): ShipType {
  const m = raceById(data, race)?.modifiers;
  if (!m) return data.ship;
  return {
    ...data.ship,
    cargoCapacity: Math.max(1, data.ship.cargoCapacity + (m.cargoCapacity ?? 0)),
    thrust: data.ship.thrust * (m.thrust ?? 1),
    turnRate: data.ship.turnRate * (m.turnRate ?? 1),
    maxSpeed: data.ship.maxSpeed * (m.maxSpeed ?? 1),
  };
}

/** A station's price as the race gets it. */
export function priceFor(
  data: GameData, race: string | null, station: Station, commodity: string,
): MarketPrice | undefined {
  const base = station.market[commodity];
  if (!base) return undefined;
  const m = raceById(data, race)?.modifiers;
  const buy = Math.round(base.buy * (m?.buyPrice ?? 1));
  // Never above the buying price, or trading back and forth at one station would pay.
  const sell = Math.min(buy, Math.round(base.sell * (m?.sellPrice ?? 1)));
  return { buy, sell };
}

export function cargoUsed(state: GameState): number {
  return Object.values(state.cargo).reduce((sum, t) => sum + t, 0);
}
