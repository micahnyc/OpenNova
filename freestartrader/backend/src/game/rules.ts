// Free Star Trader rules: docking, trading and jumps. Pure functions over GameState so
// they are easy to test and save.

import type {
  GameData, GameState, ShipMotion, Situation, StarSystem, Station,
} from '@freestartrader/shared';
import {
  arrivalZone, cargoUsed, DefaultGalaxy, keepOutRadius, lightYearsBetween, MinAltitude, priceFor,
  raceById, shipFor, speedOf, systemOfZone, type Zone, zoneById, zonesOfSystem,
} from '@freestartrader/shared';

/** An undocking ship appears this far outside docking range, metres. */
export const UndockMargin = 1000;
/** Where a jumping ship arrives, metres from the destination station. */
export const ArrivalDistance = 30_000;

export type RuleResult = { ok: true; state: GameState } | { ok: false; error: string };

const fail = (error: string): RuleResult => ({ ok: false, error });

function stationById(data: GameData, id: string): Station | undefined {
  return data.stations.find((s) => s.id === id);
}

/**
 * A point `distance` metres from the station, at rest. `aside` turns it round the station
 * from the side facing away from the planet, in radians. The ship always faces the
 * planet: from straight out the station is dead ahead, and from aside it is off to one
 * edge of the view.
 */
function nearStation(station: Station, distance: number, aside = 0): ShipMotion {
  const [sx, sy] = station.position;
  const outward = Math.atan2(sy, sx);
  return {
    x: sx + Math.cos(outward + aside) * distance,
    y: sy + Math.sin(outward + aside) * distance,
    vx: 0,
    vy: 0,
    heading: outward + Math.PI,
  };
}

/** A fresh game. Without a race it is only the backdrop to the start screen. */
export function newGame(data: GameData, time: Date, race: string | null = null): GameState {
  const station = stationById(data, data.startStation);
  if (!station) throw new Error(`Unknown start station "${data.startStation}"`);
  const modifiers = raceById(data, race)?.modifiers;
  return {
    started: race !== null,
    race,
    time: time.toISOString(),
    reputation: { ...modifiers?.reputation },
    flags: [],
    stories: { active: [], done: {} },
    credits: Math.max(0, data.startingCredits + (modifiers?.credits ?? 0)),
    cargo: {},
    zone: station.zone,
    visitedSystems: [systemOfZone(data, station.zone)],
    docked: station.id,
    ship: nearStation(station, 0),
  };
}

/** What the UI shows about the ship's surroundings. */
export function situation(state: GameState, data: GameData): Situation {
  const speed = speedOf(state.ship);
  let nearest: Situation['nearest'] = null;
  for (const s of data.stations) {
    if (s.zone !== state.zone) continue;
    const d = Math.hypot(s.position[0] - state.ship.x, s.position[1] - state.ship.y);
    if (!nearest || d < nearest.distance) nearest = { station: s.id, distance: d };
  }
  const dockable = state.docked === null && nearest
    && nearest.distance <= data.dockingRange && speed <= data.dockingSpeed
    ? nearest.station
    : null;
  return { dockable, nearest, speed };
}

export function dock(state: GameState, data: GameData): RuleResult {
  if (state.docked) return fail('Already docked');
  const s = situation(state, data);
  if (!s.nearest || s.nearest.distance > data.dockingRange) {
    return fail(`Get within ${data.dockingRange} m of a station to dock`);
  }
  if (s.speed > data.dockingSpeed) {
    return fail(`Slow below ${data.dockingSpeed} m/s to dock`);
  }
  const station = stationById(data, s.nearest.station)!;
  return {
    ok: true,
    state: { ...state, docked: station.id, ship: nearStation(station, 0) },
  };
}

export function undock(state: GameState, data: GameData): RuleResult {
  if (!state.docked) return fail('Not docked');
  const station = stationById(data, state.docked)!;
  return {
    ok: true,
    state: { ...state, docked: null, ship: nearStation(station, data.dockingRange + UndockMargin, Math.PI / 4) },
  };
}

function validTonnes(tonnes: number): boolean {
  return Number.isInteger(tonnes) && tonnes > 0;
}

export function buy(state: GameState, data: GameData, commodity: string, tonnes: number): RuleResult {
  if (!state.docked) return fail('Dock at a station to trade');
  if (!validTonnes(tonnes)) return fail('Buy a whole number of tonnes');
  const price = priceFor(data, state.race, stationById(data, state.docked)!, commodity);
  if (!price) return fail('This station does not sell that');
  const cost = price.buy * tonnes;
  if (cost > state.credits) return fail(`That costs ${cost} credits`);
  if (cargoUsed(state) + tonnes > shipFor(data, state.race).cargoCapacity) return fail('Not enough cargo space');
  return {
    ok: true,
    state: {
      ...state,
      credits: state.credits - cost,
      cargo: { ...state.cargo, [commodity]: (state.cargo[commodity] ?? 0) + tonnes },
    },
  };
}

export function sell(state: GameState, data: GameData, commodity: string, tonnes: number): RuleResult {
  if (!state.docked) return fail('Dock at a station to trade');
  if (!validTonnes(tonnes)) return fail('Sell a whole number of tonnes');
  const price = priceFor(data, state.race, stationById(data, state.docked)!, commodity);
  if (!price) return fail('This station does not buy that');
  const held = state.cargo[commodity] ?? 0;
  if (tonnes > held) return fail(`You only have ${held} t`);
  const cargo = { ...state.cargo, [commodity]: held - tonnes };
  if (cargo[commodity] === 0) delete cargo[commodity];
  return { ok: true, state: { ...state, credits: state.credits + price.sell * tonnes, cargo } };
}

/**
 * Where a ship arriving by jump appears: near the zone's first station; in deep space,
 * at the zone's centre facing its star (on the -x side); round a planet without a
 * station, clear of it on the +x side, facing it.
 */
function arrivalShip(data: GameData, zone: Zone): ShipMotion {
  const station = data.stations.find((s) => s.zone === zone.id);
  if (station) return nearStation(station, ArrivalDistance);
  const x = zone.bodyRadius > 0 ? keepOutRadius(zone.bodyRadius) + MinAltitude : 0;
  return { x, y: 0, vx: 0, vy: 0, heading: Math.PI };
}

/** Jumps to another zone in the same star system. */
export function jump(
  state: GameState, data: GameData, systems: readonly StarSystem[], zone: string,
): RuleResult {
  if (state.docked) return fail('Undock before jumping');
  if (zone === state.zone) return fail('Already here');
  const here = systems.find((s) => s.id === systemOfZone(data, state.zone));
  // Without the galaxy (the online demo), the zones in game.json.
  const target = here
    ? zonesOfSystem(data, here).find((z) => z.id === zone)
    : data.zones.find((z) => z.id === zone && systemOfZone(data, z.id) === systemOfZone(data, state.zone));
  if (!target) {
    return fail(data.zones.some((z) => z.id === zone) ? 'That is in another star system' : 'Unknown destination');
  }
  return { ok: true, state: { ...state, zone, ship: arrivalShip(data, target) } };
}

/**
 * Jumps to another star system within jump range. The ship arrives near the system's
 * first station, or in deep space facing its star when it has no zones of its own (see
 * arrivalZone). The system counts as visited.
 */
export function jumpToSystem(
  state: GameState, data: GameData, systems: readonly StarSystem[], system: string,
): RuleResult {
  if (state.docked) return fail('Undock before jumping');
  const from = systems.find((s) => s.id === systemOfZone(data, state.zone));
  const to = systems.find((s) => s.id === system);
  if (!from || !to) return fail('Unknown star system');
  if (to === from) return fail('Already in this system');
  const range = data.galaxy?.jumpRange ?? DefaultGalaxy.jumpRange;
  const distance = lightYearsBetween(from, to);
  if (distance > range) {
    return fail(`${to.name} is ${distance.toFixed(1)} ly away; the drive reaches ${range} ly`);
  }
  const zone = arrivalZone(data, system);
  const ship = arrivalShip(data, zoneById(data, zone, to)!);
  const visitedSystems = state.visitedSystems.includes(system)
    ? state.visitedSystems
    : [...state.visitedSystems, system];
  return { ok: true, state: { ...state, zone, ship, visitedSystems } };
}
