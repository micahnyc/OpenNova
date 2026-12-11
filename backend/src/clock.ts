// The game clock. With OpenSpace connected, game time is OpenSpace's simulation time:
// the player pauses and changes speed through OpenSpace, and the Sun moves with the
// game. Without OpenSpace (backend-only development), a local clock stands in.

import { EventEmitter } from 'node:events';
import type { ClockStatus } from '@opennova/shared';
import type { EngineConnection } from './engine.js';

const LocalTickMs = 100;

interface TimePayload {
  time?: string;
  deltaTime?: number;
  isPaused?: boolean;
}

/** OpenSpace sends ISO 8601 UTC without a zone designator. */
function parseEngineTime(value: string): Date {
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(value) ? value : `${value}Z`);
}

export interface ClockEvents {
  /** The current simulation time moved (forwards, backwards, or jumped). */
  time: [Date];
  /** Pause state or speed changed. */
  status: [];
}

export class GameClock extends EventEmitter<ClockEvents> {
  private now: Date;
  private deltaTime: number;
  private paused = false;
  private localTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly engine: EngineConnection,
    start: Date,
    initialDeltaTime: number,
  ) {
    super();
    this.now = start;
    this.deltaTime = initialDeltaTime;
    engine.on('connected', () => this.followEngine());
    engine.on('disconnected', () => this.runLocally());
  }

  start(): void {
    if (this.engine.connected) this.followEngine();
    else this.runLocally();
  }

  stop(): void {
    this.stopLocal();
  }

  get time(): Date {
    return this.now;
  }

  status(): ClockStatus {
    return {
      deltaTime: this.deltaTime,
      paused: this.paused,
      source: this.engine.connected ? 'openspace' : 'local',
    };
  }

  setPaused(paused: boolean): void {
    if (this.engine.connected) {
      this.engine.call('openspace.time.setPause', [paused]).catch(() => {});
      return;
    }
    this.paused = paused;
    this.emit('status');
  }

  setSpeed(secondsPerSecond: number): void {
    if (this.engine.connected) {
      this.engine.call('openspace.time.interpolateDeltaTime', [secondsPerSecond]).catch(() => {});
      if (this.paused) this.engine.call('openspace.time.setPause', [false]).catch(() => {});
      return;
    }
    this.deltaTime = secondsPerSecond;
    this.paused = false;
    this.emit('status');
  }

  /** Moves the clock, for example when loading a save. */
  setTime(time: Date): void {
    this.now = time;
    if (this.engine.connected) {
      // OpenSpace takes ISO 8601 without the trailing Z.
      this.engine.call('openspace.time.setTime', [time.toISOString().replace('Z', '')])
        .catch(() => {});
    }
    this.emit('time', time);
  }

  private followEngine(): void {
    this.stopLocal();
    this.engine.subscribe('time', { event: 'start_subscription' }, (payload) => {
      const p = payload as TimePayload;
      let statusChanged = false;
      if (typeof p.deltaTime === 'number' && p.deltaTime !== this.deltaTime) {
        this.deltaTime = p.deltaTime;
        statusChanged = true;
      }
      if (typeof p.isPaused === 'boolean' && p.isPaused !== this.paused) {
        this.paused = p.isPaused;
        statusChanged = true;
      }
      if (statusChanged) this.emit('status');
      if (typeof p.time === 'string') {
        const time = parseEngineTime(p.time);
        if (!Number.isNaN(time.getTime())) {
          this.now = time;
          this.emit('time', time);
        }
      }
    });
    this.emit('status');
  }

  private runLocally(): void {
    if (this.localTimer) return;
    let last = Date.now();
    this.localTimer = setInterval(() => {
      const realNow = Date.now();
      const realSeconds = (realNow - last) / 1000;
      last = realNow;
      if (this.paused) return;
      this.now = new Date(this.now.getTime() + realSeconds * this.deltaTime * 1000);
      this.emit('time', this.now);
    }, LocalTickMs);
    this.emit('status');
  }

  private stopLocal(): void {
    if (this.localTimer) clearInterval(this.localTimer);
    this.localTimer = null;
  }
}
