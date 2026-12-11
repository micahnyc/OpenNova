// Connection to OpenSpace's WebSocket server. Speaks the engine's JSON topic protocol:
// an API handshake first, then one topic id per request.

import { EventEmitter } from 'node:events';
import WebSocket from 'ws';

/** Matches SOCKET_API_VERSION_* in OpenSpace's include/openspace/topic/server.h. */
const ApiVersion = { major: 0, minor: 1, patch: 0 };
const ReconnectDelayMs = 2000;
const ReturnTimeoutMs = 5000;

interface Pending {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
  timer: NodeJS.Timeout;
}

export interface EngineEvents {
  connected: [];
  disconnected: [];
}

export class EngineConnection extends EventEmitter<EngineEvents> {
  private socket: WebSocket | null = null;
  private nextTopic = 1;
  private pending = new Map<number, Pending>();
  /**
   * Topics that have answered and can be asked again. OpenSpace keeps a topic that
   * returned a value until its id is used again, and refuses new topics after 1024, so
   * a fresh id for every question would soon leave the connection unable to ask any.
   */
  private freeTopics: number[] = [];
  private subscriptions = new Map<number, (payload: unknown) => void>();
  private stopped = false;
  private _connected = false;

  constructor(private readonly url: string) {
    super();
  }

  get connected(): boolean {
    return this._connected;
  }

  start(): void {
    this.stopped = false;
    this.open();
  }

  stop(): void {
    this.stopped = true;
    this.socket?.close();
  }

  /**
   * Calls an `openspace.*` Lua function. Arguments are JSON values; the engine turns
   * objects and arrays into Lua tables. With `returnValue`, resolves to the result.
   */
  call(fn: string, args: unknown[], options: { returnValue?: boolean } = {}): Promise<unknown> {
    const socket = this.socket;
    if (!socket || !this._connected) {
      return Promise.reject(new Error('Not connected to OpenSpace'));
    }
    if (options.returnValue) return this.ask({ function: fn, arguments: args }, fn);
    socket.send(JSON.stringify({
      topic: this.nextTopic++,
      type: 'luascript',
      payload: { function: fn, arguments: args, return: false },
    }));
    return Promise.resolve(undefined);
  }

  /**
   * Runs a Lua script and resolves to what it returns. Only for code we write; never
   * pass player input.
   */
  evaluate(script: string): Promise<unknown> {
    if (!this.socket || !this._connected) {
      return Promise.reject(new Error('Not connected to OpenSpace'));
    }
    return this.ask({ script }, 'a script');
  }

  private ask(payload: object, what: string): Promise<unknown> {
    const topic = this.freeTopics.pop() ?? this.nextTopic++;
    this.socket!.send(JSON.stringify({
      topic, type: 'luascript', payload: { ...payload, return: true },
    }));
    return new Promise((resolve, reject) => {
      // A topic that times out isn't free until its late answer comes, or that answer
      // could be taken for the next question's.
      const timer = setTimeout(() => {
        this.pending.delete(topic);
        reject(new Error(`No reply from OpenSpace for ${what}`));
      }, ReturnTimeoutMs);
      this.pending.set(topic, { resolve, reject, timer });
    });
  }

  /**
   * Opens a long-lived topic, such as `time`, and calls `onData` with each payload the
   * engine pushes. Subscriptions end when the connection closes; resubscribe on
   * 'connected'.
   */
  subscribe(type: string, payload: object, onData: (payload: unknown) => void): void {
    if (!this.socket || !this._connected) throw new Error('Not connected to OpenSpace');
    const topic = this.nextTopic++;
    this.subscriptions.set(topic, onData);
    this.socket.send(JSON.stringify({ topic, type, payload }));
  }

  /** Runs a Lua script in OpenSpace. Only for code we write; never pass player input. */
  runScript(script: string): void {
    if (!this.socket || !this._connected) throw new Error('Not connected to OpenSpace');
    this.socket.send(JSON.stringify({
      topic: this.nextTopic++,
      type: 'luascript',
      payload: { script, return: false },
    }));
  }

  private open(): void {
    const socket = new WebSocket(this.url);
    this.socket = socket;

    socket.on('open', () => {
      socket.send(JSON.stringify({ type: 'apiHandshake', apiVersion: ApiVersion }));
      this._connected = true;
      this.emit('connected');
    });

    socket.on('message', (data) => {
      let message: { topic?: number; payload?: unknown };
      try {
        message = JSON.parse(data.toString());
      }
      catch {
        return;
      }
      if (typeof message.topic !== 'number') return;
      const subscriber = this.subscriptions.get(message.topic);
      if (subscriber) {
        subscriber(message.payload);
        return;
      }
      this.freeTopics.push(message.topic);
      const waiting = this.pending.get(message.topic);
      if (waiting) {
        clearTimeout(waiting.timer);
        this.pending.delete(message.topic);
        waiting.resolve(message.payload);
      }
    });

    socket.on('close', () => {
      const wasConnected = this._connected;
      this._connected = false;
      this.socket = null;
      for (const [, waiting] of this.pending) {
        clearTimeout(waiting.timer);
        waiting.reject(new Error('Connection to OpenSpace closed'));
      }
      this.pending.clear();
      this.subscriptions.clear();
      this.freeTopics = [];
      if (wasConnected) this.emit('disconnected');
      if (!this.stopped) setTimeout(() => this.open(), ReconnectDelayMs);
    });

    // A failed connect is followed by 'close', which schedules the retry.
    socket.on('error', () => {});
  }
}
