// Lunar base rules. Pure functions over GameState so they are easy to test and save.
// Time is simulated time from OpenSpace's clock; rates in game data are per simulated day.

import type { BaseStatus, GameState, ModuleType, PlacedModule } from '@freelunarbase/shared';

export interface GameData {
  startingCredits: number;
  startingAir: number;
  baseAirCapacity: number;
  /** When a new game starts without OpenSpace, ISO 8601 UTC. */
  startTime?: string;
  /** Size exaggeration for module models in the 3D view; 1 is real size. */
  modelScale?: number;
  modules: ModuleType[];
}

/** Below this share of capacity, air is reported as low. */
const LowAirFraction = 0.2;

/** Longest single rules step, in simulated days; longer spans are split. */
export const MaxStepDays = 1 / 24;

export function newGame(data: GameData, time: Date): GameState {
  return {
    time: time.toISOString(),
    elapsedDays: 0,
    credits: data.startingCredits,
    air: data.startingAir,
    airCapacity: data.baseAirCapacity,
    powerProduced: 0,
    powerUsed: 0,
    status: 'ok',
    modules: [],
  };
}

function catalogMap(data: GameData): Map<string, ModuleType> {
  return new Map(data.modules.map((m) => [m.id, m]));
}

/**
 * Decides which modules are online. Producers are always online. When power runs short,
 * the most recently built consumers go offline first.
 */
function balancePower(
  modules: PlacedModule[],
  catalog: Map<string, ModuleType>,
): { modules: PlacedModule[]; produced: number; used: number } {
  let produced = 0;
  for (const m of modules) {
    const power = catalog.get(m.type)?.power ?? 0;
    if (power > 0) produced += power;
  }

  const online = new Set<string>();
  let used = 0;
  for (const m of modules) {
    const power = catalog.get(m.type)?.power ?? 0;
    if (power >= 0) {
      online.add(m.id);
    }
    else if (used - power <= produced) {
      used -= power;
      online.add(m.id);
    }
  }

  return {
    modules: modules.map((m) => ({ ...m, online: online.has(m.id) })),
    produced,
    used,
  };
}

function statusFor(state: GameState): BaseStatus {
  const hasCrew = state.modules.length > 0;
  if (hasCrew && state.air <= 0) return 'failed';
  if (state.air < state.airCapacity * LowAirFraction) return 'low-air';
  if (state.modules.some((m) => !m.online)) return 'power-shortage';
  return 'ok';
}

/**
 * Advances the base by `days` of simulated time, ending at `time`. Callers keep steps
 * short (see MaxStepDays) so that events such as running out of air happen on time.
 * A failed base no longer changes.
 */
export function step(state: GameState, data: GameData, days: number, time: Date): GameState {
  if (state.status === 'failed') return state;

  const catalog = catalogMap(data);
  const { modules, produced, used } = balancePower(state.modules, catalog);

  let air = state.air;
  let credits = state.credits;
  for (const m of modules) {
    const type = catalog.get(m.type);
    if (!type) continue;
    // Breathing doesn't stop when the power does; producing air does.
    if (type.air < 0 || m.online) air += type.air * days;
    if (m.online) credits += type.income * days;
  }

  const next: GameState = {
    ...state,
    time: time.toISOString(),
    elapsedDays: state.elapsedDays + days,
    credits,
    air: Math.min(Math.max(air, 0), state.airCapacity),
    powerProduced: produced,
    powerUsed: used,
    modules,
  };
  return { ...next, status: statusFor(next) };
}

export type RuleResult = { ok: true; state: GameState } | { ok: false; error: string };

export function placeModule(
  state: GameState,
  data: GameData,
  moduleType: string,
  lat: number,
  lon: number,
  id: string,
): RuleResult {
  const type = catalogMap(data).get(moduleType);
  if (!type) return { ok: false, error: `Unknown module type "${moduleType}"` };
  if (state.status === 'failed') return { ok: false, error: 'The base has failed' };
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    return { ok: false, error: 'Latitude must be between -90 and 90' };
  }
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
    return { ok: false, error: 'Longitude must be between -180 and 180' };
  }
  if (state.credits < type.cost) {
    return { ok: false, error: `${type.name} costs ${type.cost} credits` };
  }

  const placed: PlacedModule = { id, type: type.id, lat, lon, online: true };
  const modules = [...state.modules, placed];
  const balanced = balancePower(modules, catalogMap(data));
  const next: GameState = {
    ...state,
    credits: state.credits - type.cost,
    modules: balanced.modules,
    powerProduced: balanced.produced,
    powerUsed: balanced.used,
  };
  return { ok: true, state: { ...next, status: statusFor(next) } };
}

export function removeModule(state: GameState, data: GameData, id: string): RuleResult {
  if (!state.modules.some((m) => m.id === id)) {
    return { ok: false, error: 'No such module' };
  }
  const balanced = balancePower(
    state.modules.filter((m) => m.id !== id),
    catalogMap(data),
  );
  const next: GameState = {
    ...state,
    modules: balanced.modules,
    powerProduced: balanced.produced,
    powerUsed: balanced.used,
  };
  return { ok: true, state: { ...next, status: statusFor(next) } };
}
