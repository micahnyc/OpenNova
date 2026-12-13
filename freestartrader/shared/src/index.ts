// Types shared by the Free Star Trader backend and UI. Game state is owned by the
// backend; the UI renders it and sends intents.

import type { ClockStatus } from '@common/backend/types';
import type { GalaxySettings } from './galaxy.js';
import type { Story, StoryProgress } from './story.js';

export type { ClockStatus };
export * from './camera.js';
export * from './flight.js';
export * from './galaxy.js';
export * from './races.js';
export * from './story.js';

// ---- Game data (data/*.json) ----

/** A model to draw. Without one, a set of axes is drawn. */
export interface Modelled {
  /** Model .glb, relative to OPENNOVA_ASSET_DIR or assets/models; metres, Z up, nose along +X. */
  model?: string;
  /** Size multiplier for the model. */
  modelScale?: number;
  /** Plays the model's keyframe animation, looping, from the game's start time. */
  animated?: boolean;
  /**
   * Drawn instead when the model isn't found, as on computers without the shared asset
   * folder: one of the game's own models in assets/models.
   */
  placeholder?: { model: string; modelScale?: number };
}

export interface ShipType extends Modelled {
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

/** Stations are built big to fly around. */
export interface Station extends Modelled {
  id: string;
  name: string;
  description: string;
  zone: string;
  /** Position on the zone's flight plane, metres from the planet's centre. */
  position: [number, number];
  market: Record<string, MarketPrice>;
}

/** Art the game uses that we didn't make; see npm run credits. */
export interface Credit {
  model: string;
  title: string | null;
  author: string | null;
  source: string | null;
  license: string;
  licenseUrl: string | null;
  redistributable: boolean;
  /** Licensed for use inside the game only; releases ship it encrypted. */
  packed?: boolean;
  attribution: string;
}

/** A local flight area around one body: a flat plane through its centre. */
export interface Zone {
  id: string;
  name: string;
  /** Scene graph node whose position (not rotation) the zone follows. */
  anchorNode: string;
  /** Radius of the body, metres; ships can't fly inside it. */
  bodyRadius: number;
  /** Star system the zone is in (see galaxy.ts); "sol" when left out. */
  system?: string;
}

/** The star system a zone is in. */
export function systemOfZone(data: GameData, zone: string): string {
  return data.zones.find((z) => z.id === zone)?.system ?? 'sol';
}

/** A playable race: who the player is. Chosen once, at the start of a game. */
export interface Race {
  id: string;
  name: string;
  playstyle: string;
  description: string;
  /** What the player is told; must match the modifiers. */
  bonus: string;
  weakness: string;
  modifiers: {
    /** Added to the starting credits. */
    credits?: number;
    /** Tonnes added to the hold. */
    cargoCapacity?: number;
    /** Multipliers; 1 changes nothing. */
    buyPrice?: number;
    sellPrice?: number;
    thrust?: number;
    turnRate?: number;
    maxSpeed?: number;
    /** Starting standing by faction, -100 to 100. */
    reputation?: Record<string, number>;
  };
}

/** A power in the galaxy that keeps an opinion of the player. */
export interface Faction {
  id: string;
  name: string;
  description: string;
}

/** data/game.json, with races and factions from their own files. */
export interface GameData {
  races: Race[];
  factions: Faction[];
  startTime: string;
  startingCredits: number;
  startStation: string;
  ship: ShipType;
  commodities: Commodity[];
  stations: Station[];
  zones: Zone[];
  /** Who made the art the game uses, from data/credits.json, for the Credits screen. */
  credits?: Credit[];
  /** How close to a station's centre a ship must be to dock, metres. */
  dockingRange: number;
  /** How slow a ship must be moving to dock, m/s. */
  dockingSpeed: number;
  /** Specks around the camera that show speed in open space (GameEngine only). */
  spaceDust?: {
    count: number;
    /** Edge of the box around the camera that the specks fill, metres. */
    boxSize: number;
    /** Pixels. */
    pointSize: number;
    /** Streak length, as the distance flown in this many seconds. */
    streakTime: number;
    /** 0 to 1. */
    opacity: number;
  };
  /** How long a jump takes, seconds; DefaultJumpDrive when left out. */
  jumpDrive?: JumpDrive;
  /** Jump range and galaxy map settings; DefaultGalaxy when left out. */
  galaxy?: GalaxySettings;
}

export interface JumpDrive {
  /** Charging before the jump; the controls are locked. */
  spoolSeconds: number;
  /** The camera's flight from one zone to the other. */
  flightSeconds: number;
}

export const DefaultJumpDrive: JumpDrive = { spoolSeconds: 3, flightSeconds: 6 };

/** A jump under way. Not saved: a save or load cancels it. */
export interface JumpProgress {
  /** The zone being jumped to. */
  to: string;
  /** Charging the drive, then flying across. */
  phase: 'spool' | 'flight';
  /** Seconds left in this phase, and its whole length. */
  left: number;
  length: number;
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
  /** False until the player has picked a race or loaded a save. */
  started: boolean;
  /** The player's race, or null in saves from before races existed. */
  race: string | null;
  /** Simulation time, ISO 8601 UTC. */
  time: string;
  /** Standing with each faction, -100 to 100. */
  reputation: Record<string, number>;
  /** Facts that stories have set, to remember what the player did. */
  flags: string[];
  stories: StoryProgress;
  credits: number;
  /** Tonnes held, by commodity id. */
  cargo: Record<string, number>;
  zone: string;
  /** Star systems the player has been to, by id; the galaxy map shows what's near them. */
  visitedSystems: string[];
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
  /** Chase camera behind the ship, or overhead with north at the top. */
  | { type: 'cameraView'; overhead: boolean }
  /** Opens or closes the galaxy map around the ship. */
  | { type: 'galaxyMap'; open: boolean }
  | { type: 'dock' }
  | { type: 'undock' }
  | { type: 'buy'; commodity: string; tonnes: number }
  | { type: 'sell'; commodity: string; tonnes: number }
  | { type: 'jump'; zone: string }
  /** Takes a story from the mission board of the station the ship is docked at. */
  | { type: 'takeStory'; story: string }
  /** Answers the message a story is showing. */
  | { type: 'choose'; story: string; choice: number }
  | { type: 'abandonStory'; story: string }
  | { type: 'newGame'; race: string }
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
  /** Sent on connecting, and again whenever the story editor changes one. */
  | { type: 'stories'; stories: Story[] }
  | {
      type: 'state';
      state: GameState;
      situation: Situation;
      clock: ClockStatus;
      engineConnected: boolean;
      jump: JumpProgress | null;
      /** The galaxy map is open. */
      galaxyMap: boolean;
    }
  | { type: 'saves'; slots: string[] }
  | { type: 'notice'; message: string }
  | { type: 'error'; message: string };

/** Path of the backend's WebSocket endpoint for the UI, on the backend's HTTP port. */
export const GameSocketPath = '/game';
