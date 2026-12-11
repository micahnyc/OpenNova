// The running game: owns the authoritative state, flies the ship, handles intents from
// the UI and keeps the OpenSpace scene in step.

import type { EngineConnection, GameClock, SaveStore } from '@common/backend';
import type {
  Controls, GameData, GameState, Intent, ServerMessage,
} from '@freestartrader/shared';
import { NoControls, stepFlight } from './game/flight.js';
import { buy, dock, jump, newGame, sell, situation, undock } from './game/rules.js';
import type { RuleResult } from './game/rules.js';
import type { SceneMirror } from './scene.js';

/** Flight steps per second, and how often the ship's node is moved. */
const FlightHz = 30;
/** How often the UI gets state, at most. */
const BroadcastHz = 10;
/** How often to look again for the scene while it's still loading. */
const SceneRetryMs = 3000;

type Send = (message: ServerMessage) => void;

export class GameSession {
  private state: GameState;
  private controls: Controls = NoControls;
  private flightTimer: NodeJS.Timeout | null = null;
  private sceneRetry: NodeJS.Timeout | null = null;
  private lastFlight = Date.now();
  private lastBroadcast = 0;
  /** A GameEngine read is in flight; don't start another. */
  private reading = false;
  private readonly listeners = new Set<Send>();

  constructor(
    private readonly data: GameData,
    private readonly engine: EngineConnection,
    private readonly clock: GameClock,
    private readonly saves: SaveStore<GameState>,
    private readonly scene: SceneMirror,
  ) {
    this.state = newGame(data, clock.time);
    engine.on('connected', () => {
      this.syncScene();
      this.broadcast(true);
    });
    engine.on('disconnected', () => this.broadcast(true));
    clock.on('status', () => this.broadcast(true));
  }

  start(): void {
    this.clock.start();
    this.lastFlight = Date.now();
    this.flightTimer = setInterval(() => this.fly(), 1000 / FlightHz);
  }

  stop(): void {
    this.clock.stop();
    if (this.flightTimer) clearInterval(this.flightTimer);
    if (this.sceneRetry) clearTimeout(this.sceneRetry);
  }

  addClient(send: Send): () => void {
    this.listeners.add(send);
    send({ type: 'data', data: this.data });
    send(this.stateMessage());
    return () => this.listeners.delete(send);
  }

  async handle(intent: Intent, reply: Send): Promise<void> {
    const apply = (result: RuleResult): boolean => {
      if (!result.ok) {
        reply({ type: 'error', message: result.error });
        return false;
      }
      this.state = result.state;
      return true;
    };

    switch (intent.type) {
      case 'controls':
        // With GameEngine the keyboard flies the ship inside OpenSpace.
        this.controls = { ...NoControls, ...intent.controls };
        return;
      case 'dock':
        if (apply(dock(this.state, this.data))) {
          this.controls = NoControls;
          this.scene.setShip(this.state.ship);
          this.scene.setControlsEnabled(false);
        }
        break;
      case 'undock':
        if (apply(undock(this.state, this.data))) {
          this.scene.setShip(this.state.ship);
          this.scene.setControlsEnabled(true);
          this.scene.followShip(this.state.ship);
        }
        break;
      case 'buy':
        apply(buy(this.state, this.data, intent.commodity, intent.tonnes));
        break;
      case 'sell':
        apply(sell(this.state, this.data, intent.commodity, intent.tonnes));
        break;
      case 'jump':
        if (apply(jump(this.state, this.data, intent.zone))) {
          this.controls = NoControls;
          await this.scene.moveShipTo(this.state.zone, this.state.ship);
          this.scene.followShip(this.state.ship);
          this.scene.setControlsEnabled(true);
        }
        break;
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
        this.controls = NoControls;
        this.syncScene();
        reply({ type: 'notice', message: `Loaded "${intent.slot}"` });
        break;
      case 'listSaves':
        reply({ type: 'saves', slots: await this.saves.list() });
        return;
    }
    this.broadcast(true);
  }

  /**
   * One flight tick. With GameEngine the ship flies inside OpenSpace and this reads its
   * motion back; otherwise this flies the placeholder, using real elapsed time. Nothing
   * moves while docked or while the clock is paused.
   */
  private fly(): void {
    const now = Date.now();
    const dt = Math.min((now - this.lastFlight) / 1000, 0.25);
    this.lastFlight = now;
    this.state = { ...this.state, time: this.clock.time.toISOString() };
    if (this.state.docked || this.clock.status().paused) {
      this.broadcast();
      return;
    }
    if (this.scene.flightInEngine) {
      if (this.reading) return;
      this.reading = true;
      this.scene.readShip()
        .then((ship) => {
          if (ship && !this.state.docked) this.state = { ...this.state, ship };
          this.broadcast();
        })
        .catch(() => {})
        .finally(() => { this.reading = false; });
      return;
    }
    const zone = this.data.zones.find((z) => z.id === this.state.zone)!;
    this.state = {
      ...this.state,
      ship: stepFlight(this.state.ship, this.controls, this.data.ship, dt, zone.bodyRadius),
    };
    this.scene.updateShip(this.state.ship, 1 / FlightHz);
    this.broadcast();
  }

  private syncScene(): void {
    if (this.sceneRetry) clearTimeout(this.sceneRetry);
    this.sceneRetry = null;
    if (!this.engine.connected) return;
    this.scene.resync(this.state.zone, this.state.ship)
      .then((synced) => {
        if (synced) {
          this.scene.followShip(this.state.ship);
          this.scene.setControlsEnabled(this.state.docked === null);
          return;
        }
        this.sceneRetry = setTimeout(() => this.syncScene(), SceneRetryMs);
      })
      .catch((e: Error) => console.warn(`Could not sync scene: ${e.message}`));
  }

  private stateMessage(): ServerMessage {
    return {
      type: 'state',
      state: this.state,
      situation: situation(this.state, this.data),
      clock: this.clock.status(),
      engineConnected: this.engine.connected,
    };
  }

  private broadcast(now = false): void {
    const t = Date.now();
    if (!now && t - this.lastBroadcast < 1000 / BroadcastHz) return;
    this.lastBroadcast = t;
    const message = this.stateMessage();
    for (const send of this.listeners) send(message);
  }
}
