// The game preview on the public site. There's no backend there, so the backend's game
// session runs in this page, and the game's UI talks to it through a stand-in WebSocket.

import type { EngineConnection } from '@common/backend';
import type { Intent, ServerMessage } from '@freestartrader/shared';
import type { SceneMirror } from '../../../backend/src/scene.js';
import { GameSession } from '../../../backend/src/session.js';
import { GameClock, SaveStore } from './common.js';
import { data, openChannel, playableStories, showBanner } from './content.js';
import { EventEmitter } from './events.js';

/** OpenSpace is never there. */
const engine = Object.assign(new EventEmitter(), { connected: false }) as unknown as EngineConnection;

/** The preview draws its own scene, so whatever the session asks of OpenSpace's is ignored. */
const scene = new Proxy({ flightInEngine: false, galaxyMapOpen: false } as Record<string | symbol, unknown>, {
  get: (target, key) => (key in target ? target[key] : async () => {}),
  set: (target, key, value) => {
    target[key] = value;
    return true;
  },
}) as unknown as SceneMirror;

const clock = new GameClock(engine, new Date(data.startTime), 1);
const session = new GameSession(data, engine, clock, new SaveStore(), scene);
session.setStories(playableStories());
session.start();

class LocalSocket extends EventTarget {
  static readonly OPEN = 1;
  readyState = 0;
  private readonly send_ = (message: ServerMessage): void => {
    // Copied, as sending over a network would.
    this.dispatchEvent(new MessageEvent('message', { data: JSON.stringify(message) }));
  };

  constructor() {
    super();
    setTimeout(() => {
      this.readyState = LocalSocket.OPEN;
      this.dispatchEvent(new Event('open'));
      session.addClient(this.send_);
    });
  }

  send(text: string): void {
    session.handle(JSON.parse(text) as Intent, this.send_).catch((e: Error) => {
      this.send_({ type: 'error', message: e.message });
    });
  }
}
globalThis.WebSocket = LocalSocket as unknown as typeof WebSocket;

const channel = openChannel();
channel.onmessage = ({ data: message }) => {
  if (message.type !== 'storiesChanged' && message.type !== 'play') return;
  session.setStories(playableStories());
  if (message.type === 'play') {
    channel.postMessage({ type: 'played', problem: session.playStory(message.id) });
  }
};

await import('../main.js');
showBanner('Online demo: saves stay in this browser');
