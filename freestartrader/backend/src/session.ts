// The running game: owns the authoritative state, flies the ship, handles intents from
// the UI and keeps the OpenSpace scene in step.

import { type EngineConnection, type GameClock, oneAtATime, type SaveStore } from '@common/backend';
import type {
  Controls, GameData, GameState, Intent, JumpProgress, ServerMessage, Story, StoryEvent,
  StoryResult,
} from '@freestartrader/shared';
import {
  abandonStory, boardStories, checkGoals, choose, DefaultJumpDrive, findStory, NoControls,
  pruneStories, shipFor, startStory, stepFlight, storyEvent,
} from '@freestartrader/shared';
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
  /** Rebuilds the scene from the current state, never two rebuilds at once. */
  private readonly syncScene = oneAtATime(() => this.resyncScene());
  private lastFlight = Date.now();
  private lastBroadcast = 0;
  /** A GameEngine read is in flight; don't start another. */
  private reading = false;
  private stories: Story[] = [];
  private readonly listeners = new Set<Send>();
  /** A jump under way: its zone, phase, and when the phase ends (ms since the epoch). */
  private jumping: {
    to: string; phase: JumpProgress['phase']; ends: number; length: number;
    timer: NodeJS.Timeout | null;
  } | null = null;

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
    this.cancelJump();
  }

  addClient(send: Send): () => void {
    this.listeners.add(send);
    send({ type: 'data', data: this.data });
    send({ type: 'stories', stories: this.stories });
    send(this.stateMessage());
    return () => this.listeners.delete(send);
  }

  /** Replaces the stories the game runs; progress in ones that are gone is dropped. */
  setStories(stories: Story[]): void {
    this.stories = stories;
    this.state = pruneStories(this.state, stories);
    for (const send of this.listeners) send({ type: 'stories', stories });
    this.broadcast(true);
  }

  /** Starts a story now for the editor, afresh. Returns why it couldn't, or null. */
  playStory(id: string): string | null {
    if (!this.state.started) return 'Start a game first: pick a race in the game window';
    if (!findStory(this.stories, id)) return 'Fix the problems in this story and save it first';
    const { [id]: _ended, ...done } = this.state.stories.done;
    const active = this.state.stories.active.filter((a) => a.story !== id);
    this.state = { ...this.state, stories: { active, done } };
    this.tell(startStory(this.state, this.data, this.stories, id));
    // Ahead of any message already showing: it's the one being tried.
    const { stories } = this.state;
    const first = [...stories.active].sort((x, y) => Number(y.story === id) - Number(x.story === id));
    this.state = { ...this.state, stories: { ...stories, active: first } };
    this.broadcast(true);
    return null;
  }

  /** Takes on what a story did, and shows its notices to the player. */
  private tell(result: StoryResult): void {
    this.state = result.state;
    for (const message of result.notices) {
      for (const send of this.listeners) send({ type: 'notice', message });
    }
  }

  private storyEvent(event: StoryEvent): void {
    this.tell(storyEvent(this.state, this.data, this.stories, event));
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

    if (!this.state.started && !['newGame', 'load', 'listSaves'].includes(intent.type)) {
      if (intent.type === 'cameraView') this.scene.setOverhead(intent.overhead);
      else if (intent.type !== 'controls') reply({ type: 'error', message: 'Start a game first' });
      return;
    }

    const busy = ['controls', 'dock', 'jump', 'save'];
    if (this.jumping && busy.includes(intent.type)) {
      if (intent.type !== 'controls') {
        reply({ type: 'error', message: 'Wait until the jump is over' });
      }
      return;
    }

    switch (intent.type) {
      case 'cameraView':
        this.scene.setOverhead(intent.overhead);
        return;
      case 'galaxyMap':
        this.scene.setGalaxyMapOpen(intent.open);
        break;
      case 'controls':
        // With GameEngine the keyboard flies the ship inside OpenSpace.
        this.controls = { ...NoControls, ...intent.controls };
        return;
      case 'dock':
        if (apply(dock(this.state, this.data))) {
          this.controls = NoControls;
          this.scene.setShip(this.state.ship);
          this.scene.setControlsEnabled(false);
          this.scene.viewStation(this.state.docked!);
          this.storyEvent('dock');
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
        if (apply(buy(this.state, this.data, intent.commodity, intent.tonnes))) {
          this.tell(checkGoals(this.state, this.data, this.stories));
        }
        break;
      case 'sell':
        apply(sell(this.state, this.data, intent.commodity, intent.tonnes));
        break;
      case 'jump': {
        // Checked now, so a jump that can't happen says so at once; done after the spool.
        const check = jump(this.state, this.data, intent.zone);
        if (!check.ok) return reply({ type: 'error', message: check.error });
        this.controls = NoControls;
        this.scene.setControlsEnabled(false);
        this.startJumpPhase(intent.zone, 'spool');
        break;
      }
      case 'takeStory':
        if (!boardStories(this.state, this.stories).some((s) => s.id === intent.story)) {
          return reply({ type: 'error', message: 'That mission is no longer available' });
        }
        this.tell(startStory(this.state, this.data, this.stories, intent.story));
        break;
      case 'choose': {
        const result = choose(
          this.state, this.data, this.stories, intent.story, intent.choice,
        );
        if ('error' in result) return reply({ type: 'error', message: result.error });
        this.tell(result);
        break;
      }
      case 'abandonStory':
        this.tell(abandonStory(this.state, this.stories, intent.story));
        break;
      case 'newGame':
        if (!this.data.races.some((r) => r.id === intent.race)) {
          return reply({ type: 'error', message: 'Pick a race' });
        }
        this.cancelJump();
        this.state = newGame(this.data, this.clock.time, intent.race);
        this.controls = NoControls;
        this.storyEvent('newGame');
        this.syncScene();
        break;
      case 'save':
        await this.saves.save(intent.slot, this.state);
        reply({ type: 'notice', message: `Saved "${intent.slot}"` });
        reply({ type: 'saves', slots: await this.saves.list() });
        return;
      case 'load':
        this.state = pruneStories(await this.saves.load(intent.slot), this.stories);
        this.cancelJump();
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
   * A jump in two phases. While the drive spools up the controls are locked and the ship
   * coasts. Then the ship moves to the other zone and the camera flies after it; once
   * it's there the player has the controls back, and stories hear of the jump.
   */
  private startJumpPhase(to: string, phase: JumpProgress['phase']): void {
    const drive = this.data.jumpDrive ?? DefaultJumpDrive;
    const seconds = phase === 'spool' ? drive.spoolSeconds : drive.flightSeconds;
    const timer = setTimeout(() => {
      if (this.jumping?.timer !== timer) return;
      if (phase === 'spool') this.startJumpPhase(to, 'flight');
      else void this.arrive();
    }, seconds * 1000);
    this.jumping = { to, phase, ends: Date.now() + seconds * 1000, length: seconds, timer };
    if (phase === 'flight') {
      const result = jump(this.state, this.data, to);
      if (!result.ok) {
        this.cancelJump();
        this.scene.setControlsEnabled(true);
        for (const send of this.listeners) send({ type: 'error', message: result.error });
      }
      else {
        this.state = result.state;
        this.scene.jumpTo(to, this.state.ship, seconds)
          .catch((e: Error) => console.warn(`Jump: ${e.message}`));
      }
    }
    this.broadcast(true);
  }

  private async arrive(): Promise<void> {
    if (!this.jumping) return;
    this.jumping.timer = null;
    await this.scene.arrive(this.state.ship).catch((e: Error) => console.warn(`Jump: ${e.message}`));
    // A load or new game while the camera settled has taken over.
    if (this.jumping?.timer !== null) return;
    this.jumping = null;
    this.scene.setControlsEnabled(true);
    this.storyEvent('jump');
    this.broadcast(true);
  }

  private cancelJump(): void {
    if (this.jumping?.timer) clearTimeout(this.jumping.timer);
    this.jumping = null;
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
      ship: stepFlight(
        this.state.ship, this.controls, shipFor(this.data, this.state.race), dt, zone.bodyRadius,
      ),
    };
    this.scene.updateShip(this.state.ship, 1 / FlightHz);
    this.broadcast();
  }

  private async resyncScene(): Promise<void> {
    if (this.sceneRetry) clearTimeout(this.sceneRetry);
    this.sceneRetry = null;
    this.scene.shipStats = shipFor(this.data, this.state.race);
    this.scene.visitedSystems = this.state.visitedSystems;
    if (!this.engine.connected) return;
    await this.scene.resync(this.state.zone, this.state.ship)
      .then((synced) => {
        if (synced) {
          this.scene.followShip(this.state.ship);
          this.scene.setControlsEnabled(this.state.docked === null);
          if (this.state.docked) this.scene.viewStation(this.state.docked);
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
      galaxyMap: this.scene.galaxyMapOpen,
      jump: this.jumping && {
        to: this.jumping.to,
        phase: this.jumping.phase,
        left: Math.max(0, (this.jumping.ends - Date.now()) / 1000),
        length: this.jumping.length,
      },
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
