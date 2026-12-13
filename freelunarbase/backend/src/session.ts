// The running game: owns the authoritative state, advances the rules as game time
// passes, handles intents from the UI and keeps the OpenSpace scene in step.
//
// Game time is the GameClock: OpenSpace's simulation time when connected. The rules
// advance by however much simulated time passed, in steps of at most MaxStepDays.

import { randomUUID } from 'node:crypto';
import type { GameState, Intent, ModuleType, ServerMessage } from '@freelunarbase/shared';
import { SpeedSteps } from '@freelunarbase/shared';
import {
  type EngineConnection, type GameClock, type ModelLibrary, oneAtATime, type SaveStore,
} from '@common/backend';
import type { GameData } from './game/rules.js';
import { MaxStepDays, newGame, placeModule, removeModule, step } from './game/rules.js';
import { SceneMirror } from './scene.js';

/** How often to look again for the globe while the scene is still loading. */
const SceneRetryMs = 3000;
/** Larger forward jumps (someone set the date years ahead) are not simulated. */
const MaxCatchUpDays = 400;
/** After moving the clock, ignore time updates until one arrives near the target. */
const SetTimeToleranceMs = 60_000;
const SetTimeTimeoutMs = 5000;
/** Time updates arrive many times a second; the UI doesn't need them all. */
const BroadcastIntervalMs = 250;
const DayMs = 86_400_000;

type Send = (message: ServerMessage) => void;

export class GameSession {
  private state: GameState;
  private sceneRetry: NodeJS.Timeout | null = null;
  /** Rebuilds the scene from the current state, never two rebuilds at once. */
  private readonly syncScene = oneAtATime(() => this.resyncScene());
  private waitingForGlobe = false;
  /** Set while the clock is being moved, so the jump isn't simulated. */
  private pendingTime: { target: number; since: number } | null = null;
  /** The next time update sets the baseline instead of being simulated. */
  private rebaseNext = true;
  private lastBroadcast = 0;
  private broadcastTimer: NodeJS.Timeout | null = null;
  private readonly catalog: Map<string, ModuleType>;
  private readonly scene: SceneMirror;
  private readonly listeners = new Set<Send>();

  constructor(
    private readonly data: GameData,
    private readonly engine: EngineConnection,
    private readonly clock: GameClock,
    private readonly saves: SaveStore<GameState>,
    models: ModelLibrary,
  ) {
    this.state = newGame(data, clock.time);
    this.catalog = new Map(data.modules.map((m) => [m.id, m]));
    this.scene = new SceneMirror(engine, { models, modelScale: data.modelScale ?? 1 });

    engine.on('connected', () => {
      // A game in progress keeps its time and moves OpenSpace's clock to it; a fresh
      // game adopts whatever time OpenSpace is at.
      if (this.state.elapsedDays > 0 || this.state.modules.length > 0) {
        this.moveClock(new Date(this.state.time));
      }
      else {
        this.rebaseNext = true;
      }
      this.syncScene();
      this.broadcastState();
    });
    engine.on('disconnected', () => this.broadcastState());
    clock.on('time', (time) => this.advanceTo(time));
    clock.on('status', () => this.broadcastState());
  }

  start(): void {
    this.clock.start();
  }

  stop(): void {
    this.clock.stop();
    if (this.sceneRetry) clearTimeout(this.sceneRetry);
    if (this.broadcastTimer) clearTimeout(this.broadcastTimer);
  }

  /** Registers a UI client and sends it everything it needs to draw. */
  addClient(send: Send): () => void {
    this.listeners.add(send);
    send({ type: 'catalog', modules: this.data.modules });
    send(this.stateMessage());
    return () => this.listeners.delete(send);
  }

  async handle(intent: Intent, reply: Send): Promise<void> {
    switch (intent.type) {
      case 'placeModule': {
        const id = randomUUID();
        const result = placeModule(
          this.state, this.data, intent.moduleType, intent.lat, intent.lon, id,
        );
        if (!result.ok) return reply({ type: 'error', message: result.error });
        this.state = result.state;
        const placed = this.state.modules.find((m) => m.id === id)!;
        this.scene.add(placed, this.catalog.get(placed.type)).catch(() => {});
        break;
      }
      case 'removeModule': {
        const module = this.state.modules.find((m) => m.id === intent.id);
        const result = removeModule(this.state, this.data, intent.id);
        if (!result.ok) return reply({ type: 'error', message: result.error });
        this.state = result.state;
        if (module) this.scene.remove(module).catch(() => {});
        break;
      }
      case 'setPaused':
        this.clock.setPaused(intent.paused);
        return;
      case 'setSpeed':
        if (!SpeedSteps.some((s) => s.secondsPerSecond === intent.secondsPerSecond)) {
          return reply({ type: 'error', message: 'Unknown speed' });
        }
        this.clock.setSpeed(intent.secondsPerSecond);
        return;
      case 'newGame':
        this.state = newGame(this.data, this.clock.time);
        this.syncScene();
        break;
      case 'save':
        await this.saves.save(intent.slot, this.state);
        reply({ type: 'notice', message: `Saved "${intent.slot}"` });
        reply({ type: 'saves', slots: await this.saves.list() });
        return;
      case 'load':
        this.state = await this.saves.load(intent.slot);
        this.moveClock(new Date(this.state.time));
        this.syncScene();
        reply({ type: 'notice', message: `Loaded "${intent.slot}"` });
        break;
      case 'listSaves':
        reply({ type: 'saves', slots: await this.saves.list() });
        return;
    }
    this.broadcastState(true);
  }

  /** Moves the game clock without simulating the jump. */
  private moveClock(time: Date): void {
    this.pendingTime = { target: time.getTime(), since: Date.now() };
    this.clock.setTime(time);
  }

  private advanceTo(time: Date): void {
    const now = time.getTime();

    if (this.pendingTime) {
      const near = Math.abs(now - this.pendingTime.target) <= SetTimeToleranceMs;
      const expired = Date.now() - this.pendingTime.since > SetTimeTimeoutMs;
      if (!near && !expired) return;
      this.pendingTime = null;
      this.rebaseNext = true;
    }

    if (this.rebaseNext) {
      this.rebaseNext = false;
      this.state = { ...this.state, time: time.toISOString() };
      this.broadcastState();
      return;
    }

    const days = (now - Date.parse(this.state.time)) / DayMs;
    if (days <= 0) {
      // Time went backwards (someone rewound OpenSpace): follow it, undo nothing.
      if (days < 0) this.state = { ...this.state, time: time.toISOString() };
      return;
    }
    if (days > MaxCatchUpDays) {
      console.warn(`Clock jumped ${Math.round(days)} days; not simulating the gap`);
      this.state = { ...this.state, time: time.toISOString() };
      this.broadcastState();
      return;
    }

    let remaining = days;
    let at = Date.parse(this.state.time);
    while (remaining > 1e-9) {
      const chunk = Math.min(remaining, MaxStepDays);
      at += chunk * DayMs;
      remaining -= chunk;
      this.state = step(this.state, this.data, chunk, new Date(remaining > 1e-9 ? at : now));
    }
    this.broadcastState();
  }

  private async resyncScene(): Promise<void> {
    if (this.sceneRetry) clearTimeout(this.sceneRetry);
    this.sceneRetry = null;
    if (!this.engine.connected) return;
    await this.scene.resync(this.state.modules, this.catalog)
      .then((synced) => {
        if (synced) {
          this.waitingForGlobe = false;
          return;
        }
        if (!this.waitingForGlobe) console.log('Waiting for the Moon to load in OpenSpace');
        this.waitingForGlobe = true;
        this.sceneRetry = setTimeout(() => this.syncScene(), SceneRetryMs);
      })
      .catch((e: Error) => console.warn(`Could not sync scene: ${e.message}`));
  }

  private stateMessage(): ServerMessage {
    return {
      type: 'state',
      state: this.state,
      clock: this.clock.status(),
      engineConnected: this.engine.connected,
    };
  }

  /** Sends state to every UI, at most every BroadcastIntervalMs unless `now` is set. */
  private broadcastState(now = false): void {
    const wait = this.lastBroadcast + BroadcastIntervalMs - Date.now();
    if (!now && wait > 0) {
      this.broadcastTimer ??= setTimeout(() => {
        this.broadcastTimer = null;
        this.broadcastState(true);
      }, wait);
      return;
    }
    this.lastBroadcast = Date.now();
    const message = this.stateMessage();
    for (const send of this.listeners) send(message);
  }
}
