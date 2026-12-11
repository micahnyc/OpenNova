// Types shared by the Free Star Trader backend and UI. Game state is owned by the
// backend; the UI renders it and sends intents.

import type { ClockStatus } from '@common/backend/types';

export type { ClockStatus };

// ---- Game data (data/game.json) ----

export interface ShipType {
  id: string;
  name: string;
  /** Cargo space, in tonnes. */
  cargoCapacity: number;
  /** Acceleration with the main engine on, m/s². */
  thrust: number;
  /** Turn rate, degrees per second. */
  turnRate: number;
  /** Top speed, m/s. */
  maxSpeed: number;
  /** Model file under assets/models, metres, Z up, nose along +X. */
  model?: string;
}

export interface Commodity {
  id: string;
  name: string;
  description: string;
}

/** What a station's market charges and pays per tonne. */
export interface MarketPrice {
  /** Price the player pays to buy. */
  buy: number;
  /** Price the player is paid to sell. */
  sell: number;
}

export interface Station {
  id: string;
  name: string;
  description: string;
  zone: string;
  /** Position on the zone's flight plane, metres from the planet's centre. */
  position: [number, number];
  market: Record<string, MarketPrice>;
  model?: string;
  /** Size multiplier for the model; stations are built big to fly around. */
  modelScale?: number;
}

/** A local flight area around one body: a flat plane through its centre. */
export interface Zone {
  id: string;
  name: string;
  /** Scene graph node whose position (not rotation) the zone follows. */
  anchorNode: string;
  /** Radius of the body, metres; ships can't fly inside it. */
  bodyRadius: number;
}

export interface GameData {
  startTime: string;
  startingCredits: number;
  startStation: string;
  ship: ShipType;
  commodities: Commodity[];
  stations: Station[];
  zones: Zone[];
  /** How close to a station's centre a ship must be to dock, metres. */
  dockingRange: number;
  /** How slow a ship must be moving to dock, m/s. */
  dockingSpeed: number;
  /** Specks around the camera that show speed in open space (GameEngine only). */
  spaceDust?: { count: number; boxSize: number; pointSize: number };
}

// ---- Game state ----

/** The ship's motion on its zone's flight plane. */
export interface ShipMotion {
  /** Metres from the planet's centre. */
  x: number;
  y: number;
  /** m/s. */
  vx: number;
  vy: number;
  /** Radians, counter-clockwise from +x. */
  heading: number;
}

export interface GameState {
  /** Simulation time, ISO 8601 UTC. */
  time: string;
  credits: number;
  /** Tonnes held, by commodity id. */
  cargo: Record<string, number>;
  zone: string;
  /** Station the ship is docked at, or null in flight. */
  docked: string | null;
  ship: ShipMotion;
}

/** Held flight controls. */
export interface Controls {
  thrust: boolean;
  left: boolean;
  right: boolean;
  /** Fire thrusters against the current velocity. */
  brake: boolean;
}

// ---- Messages ----

export type Intent =
  | { type: 'controls'; controls: Controls }
  | { type: 'dock' }
  | { type: 'undock' }
  | { type: 'buy'; commodity: string; tonnes: number }
  | { type: 'sell'; commodity: string; tonnes: number }
  | { type: 'jump'; zone: string }
  | { type: 'newGame' }
  | { type: 'save'; slot: string }
  | { type: 'load'; slot: string }
  | { type: 'listSaves' };

/** Things the UI shows that follow from state but aren't saved. */
export interface Situation {
  /** Station close and slow enough to dock with, if any. */
  dockable: string | null;
  /** Nearest station and its distance, metres. */
  nearest: { station: string; distance: number } | null;
  speed: number;
}

export type ServerMessage =
  | { type: 'data'; data: GameData }
  | {
      type: 'state';
      state: GameState;
      situation: Situation;
      clock: ClockStatus;
      engineConnected: boolean;
    }
  | { type: 'saves'; slots: string[] }
  | { type: 'notice'; message: string }
  | { type: 'error'; message: string };

/** Path of the backend's WebSocket endpoint for the UI, on the backend's HTTP port. */
export const GameSocketPath = '/game';
