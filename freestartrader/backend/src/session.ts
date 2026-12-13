// The running game: owns the authoritative state, flies the ship, handles intents from
// the UI and keeps the OpenSpace scene in step.

import { type EngineConnection, type GameClock, oneAtATime, type SaveStore } from '@common/backend';
import type {
  Controls, GalaxyView, GameData, GameState, Intent, JumpProgress, ServerMessage, StarSystem,
  Story, StoryEvent, StoryResult,
} from '@freestartrader/shared';
import {
  abandonStory, arrivalZone, boardStories, checkGoals, choose, DefaultGalaxy, DefaultJumpDrive,
  findStory, JumpFlashSeconds, NoControls, pruneStories, shipFor, startStory, stepFlight,
  storyEvent, systemOfZone, systemsInRange, systemSummary, zoneById, zonesOfSystem,
} from '@freestartrader/shared';
import {
  buy, dock, jump, jumpToSystem, newGame, sell, situation, undock,
} from './game/rules.js';
import type { RuleResult } from './game/rules.js';
import type { Hud } from './hud.js';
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
  /**
   * A jump under way: its zone (and star system, going to another), phase, and when the
   * phase ends (ms since the epoch).
   */
  private jumping: {
    to: string; system: string | null; phase: JumpProgress['phase']; ends: number;
    length: number; timer: NodeJS.Timeout | null;
  } | null = null;
  /** The system picked on the galaxy map, and the zone on the system map. Not saved. */
  private selected: string | null = null;
  private selectedZone: string | null = null;
  /** The galaxy view last sent to the UI, as JSON, to send it only when it changes. */
  private sentGalaxy = '';

  constructor(
    private readonly data: GameData,
    private readonly engine: EngineConnection,
    private readonly clock: GameClock,
    private readonly saves: SaveStore<GameState>,
    private readonly scene: SceneMirror,
    /** The star systems (see galaxy.ts); none in the online demo. */
    private readonly systems: readonly StarSystem[] = [],
    /** The HUD and display settings; none in the online demo. */
    private readonly hud: Hud | null = null,
  ) {
    this.state = newGame(data, clock.time);
    if (hud) {
      scene.markersInView = hud.display.markersInView;
      hud.onChange = (display) => {
        this.scene.setMarkersInView(display.markersInView);
        for (const send of this.listeners) send({ type: 'display', display });
      };
    }
    engine.on('connected', () => {
      this.syncScene();
      this.hud?.sync().catch((e: Error) => console.warn(`HUD: ${e.message}`));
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
    const galaxy = this.galaxyView();
    if (galaxy) send({ type: 'galaxy', galaxy });
    if (this.hud) send({ type: 'display', display: this.hud.display });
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

    // How the game is shown, in or out of a game.
    if (intent.type === 'hudPanel' || intent.type === 'markersInView'
      || intent.type === 'windowLayout') {
      // The HUD tells everyone through onChange, once OpenSpace has the change.
      if (intent.type === 'hudPanel') this.hud?.setPanel(intent.panel, intent.shown);
      else if (intent.type === 'markersInView') this.hud?.setMarkers(intent.shown);
      else this.hud?.setLayout(intent.layout);
      return;
    }

    if (intent.type === 'quit') {
      // At once: the player chose Quit Game. In a cluster, every computer closes.
      if (this.engine.connected) await this.engine.call('openspace.toggleShutdown', [0]);
      else reply({ type: 'error', message: 'Quit Game closes OpenSpace, which isn\'t connected' });
      return;
    }

    if (!this.state.started && !['newGame', 'load', 'listSaves'].includes(intent.type)) {
      if (intent.type === 'cameraView') this.scene.setOverhead(intent.overhead);
      else if (intent.type !== 'controls') reply({ type: 'error', message: 'Start a game first' });
      return;
    }

    const busy = ['controls', 'dock', 'jump', 'jumpSystem', 'selectSystem', 'selectZone', 'save'];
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
      case 'map':
        this.scene.setMap(intent.map);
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
        const check = jump(this.state, this.data, this.systems, intent.zone);
        if (!check.ok) return reply({ type: 'error', message: check.error });
        this.controls = NoControls;
        this.scene.setControlsEnabled(false);
        this.startJumpPhase(intent.zone, null, 'spool');
        break;
      }
      case 'jumpSystem': {
        const check = jumpToSystem(this.state, this.data, this.systems, intent.system);
        if (!check.ok) return reply({ type: 'error', message: check.error });
        this.controls = NoControls;
        this.scene.setControlsEnabled(false);
        this.startJumpPhase(arrivalZone(this.data, intent.system), intent.system, 'spool');
        break;
      }
      case 'selectSystem': {
        const view = this.galaxyView();
        if (intent.system !== null && !view?.inRange.some((s) => s.id === intent.system)) {
          return reply({ type: 'error', message: 'That system is out of jump range' });
        }
        this.select(intent.system);
        break;
      }
      case 'selectZone': {
        const view = this.galaxyView();
        if (intent.zone !== null && !view?.zones.some((z) => z.id === intent.zone)) {
          return reply({ type: 'error', message: 'There is no such place in this system' });
        }
        this.selectZone(intent.zone);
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
        this.select(null);
        this.selectZone(null);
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
        this.select(null);
        this.selectZone(null);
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

  /** Picks a system on the galaxy map, or none, and marks it there. */
  private select(system: string | null): void {
    this.selected = system;
    this.scene.selectSystem(system);
  }

  /** Picks a zone on the system map, or none, and marks it there. */
  private selectZone(zone: string | null): void {
    this.selectedZone = zone;
    this.scene.selectZone(zone);
  }

  /**
   * A jump in two phases. While the drive spools up the controls are locked and the ship
   * coasts. Then the ship moves to the other zone and the camera flies after it; once
   * it's there the player has the controls back, and stories hear of the jump.
   *
   * Going to another star system, the screen flashes white instead (see
   * JumpFlashSeconds); under it the old system goes and the new one comes, and the
   * flash fades out on the ship in the new system.
   */
  private startJumpPhase(to: string, system: string | null, phase: JumpProgress['phase']): void {
    const drive = this.data.jumpDrive ?? DefaultJumpDrive;
    const seconds = phase === 'spool' ? drive.spoolSeconds : drive.flightSeconds;
    const timer = setTimeout(() => {
      if (this.jumping?.timer !== timer) return;
      if (phase === 'spool') this.startJumpPhase(to, system, 'flight');
      else void this.arrive();
    }, seconds * 1000);
    this.jumping = {
      to, system, phase, ends: Date.now() + seconds * 1000, length: seconds, timer,
    };
    if (phase === 'flight') {
      const result = system === null
        ? jump(this.state, this.data, this.systems, to)
        : jumpToSystem(this.state, this.data, this.systems, system);
      if (!result.ok) {
        this.cancelJump();
        this.scene.setControlsEnabled(true);
        for (const send of this.listeners) send({ type: 'error', message: result.error });
      }
      else if (system === null) {
        this.state = result.state;
        this.selectZone(null);
        this.scene.jumpTo(to, this.state.ship, seconds)
          .catch((e: Error) => console.warn(`Jump: ${e.message}`));
      }
      else {
        this.state = result.state;
        this.select(null);
        this.selectZone(null);
        this.scene.visitedSystems = this.state.visitedSystems;
        const ship = this.state.ship;
        setTimeout(() => {
          if (this.jumping?.timer !== timer) return;
          this.scene.jumpToSystem(to, ship)
            .catch((e: Error) => console.warn(`Jump: ${e.message}`));
        }, JumpFlashSeconds * 1000 + 100);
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
      // In a jump's flight the ship's node is taken down and put back: nothing to read.
      if (this.reading || this.jumping?.phase === 'flight') {
        this.broadcast();
        return;
      }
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
    const zone = zoneById(
      this.data, this.state.zone, this.systems.find((s) => s.id === systemOfZone(this.data, this.state.zone)),
    )!;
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
          // The first sync adds the systems from OpenSpace's star catalogue.
          this.broadcast(true);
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
      map: this.scene.map,
      jump: this.jumping && {
        to: this.jumping.to,
        system: this.jumping.system,
        phase: this.jumping.phase,
        left: Math.max(0, (this.jumping.ends - Date.now()) / 1000),
        length: this.jumping.length,
      },
    };
  }

  /** What the UI lists about the galaxy around the ship; null without star systems. */
  private galaxyView(): GalaxyView | null {
    const here = this.systems.find((s) => s.id === systemOfZone(this.data, this.state.zone));
    if (!here) return null;
    const jumpRange = this.data.galaxy?.jumpRange ?? DefaultGalaxy.jumpRange;
    return {
      system: systemSummary(here, here),
      inRange: systemsInRange(this.systems, here, jumpRange).map((s) => systemSummary(s, here)),
      selected: this.selected,
      jumpRange,
      zones: zonesOfSystem(this.data, here).map((z) => ({ id: z.id, name: z.name })),
      selectedZone: this.selectedZone,
    };
  }

  private broadcast(now = false): void {
    // Only intents and jumps change it, and those broadcast at once.
    const galaxy = now ? this.galaxyView() : null;
    const json = JSON.stringify(galaxy);
    if (galaxy && json !== this.sentGalaxy) {
      this.sentGalaxy = json;
      for (const send of this.listeners) send({ type: 'galaxy', galaxy });
    }
    const t = Date.now();
    if (!now && t - this.lastBroadcast < 1000 / BroadcastHz) return;
    this.lastBroadcast = t;
    const message = this.stateMessage();
    for (const send of this.listeners) send(message);
  }
}
