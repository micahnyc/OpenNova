// Types shared by the backend and the UI. Game state here is owned by the backend; the
// UI only renders it and sends intents.

/** A kind of base module, loaded from game data. */
export interface ModuleType {
  id: string;
  name: string;
  description: string;
  /** Credits to build. */
  cost: number;
  /** Power produced (positive) or drawn (negative) while online. A rate, not a stock. */
  power: number;
  /** Air produced (positive) or used (negative) per simulated day. Use applies offline too. */
  air: number;
  /** Credits earned (positive) or paid (negative) per simulated day while online. */
  income: number;
  /** Model .glb, relative to OPENNOVA_ASSET_DIR or assets/models; metres, Y up. Without one, a label is shown. */
  model?: string;
}

/** A module placed on the surface. */
export interface PlacedModule {
  id: string;
  type: string;
  lat: number;
  lon: number;
  online: boolean;
}

export type BaseStatus = 'ok' | 'power-shortage' | 'low-air' | 'failed';

export interface GameState {
  /** Simulation time the state is at, ISO 8601 UTC. Game time is OpenSpace's clock. */
  time: string;
  /** Simulated days since the game started. */
  elapsedDays: number;
  credits: number;
  air: number;
  airCapacity: number;
  powerProduced: number;
  powerUsed: number;
  status: BaseStatus;
  modules: PlacedModule[];
}

/** What the player asks for. The backend validates every intent. */
export type Intent =
  | { type: 'placeModule'; moduleType: string; lat: number; lon: number }
  | { type: 'removeModule'; id: string }
  | { type: 'setPaused'; paused: boolean }
  /** Simulated seconds per real second; one of SpeedSteps. */
  | { type: 'setSpeed'; secondsPerSecond: number }
  | { type: 'newGame' }
  | { type: 'save'; slot: string }
  | { type: 'load'; slot: string }
  | { type: 'listSaves' };

/** What the backend sends to the UI. */
export type ServerMessage =
  | { type: 'catalog'; modules: ModuleType[] }
  | { type: 'state'; state: GameState; clock: ClockStatus; engineConnected: boolean }
  | { type: 'saves'; slots: string[] }
  | { type: 'notice'; message: string }
  | { type: 'error'; message: string };

import type { ClockStatus } from '@common/backend/types';

export type { ClockStatus };

/** Speed choices offered to the player, in simulated seconds per real second. */
export const SpeedSteps = [
  { label: '1 h/s', secondsPerSecond: 3600 },
  { label: '6 h/s', secondsPerSecond: 21600 },
  { label: '1 day/s', secondsPerSecond: 86400 },
] as const;

/** Path of the backend's WebSocket endpoint for the UI, on the backend's HTTP port. */
export const GameSocketPath = '/game';
