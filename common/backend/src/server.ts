// The server every game backend runs: serves the game's UI and whatever directories
// OpenSpace asks for, accepts the UI's WebSocket, reports served directories to the
// WebGui module, and shuts down with OpenSpace when started with --auto-close.

import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import path from 'node:path';
import { WebSocketServer } from 'ws';
import type { BackendArgs } from './args.js';
import type { EngineConnection } from './engine.js';
import type { ImageLibrary, ModelLibrary } from './assets.js';
import { createStaticHandler, parseDirectories, serveFile } from './static.js';

export interface ClientHandlers<Intent> {
  onIntent(intent: Intent): void;
  onClose(): void;
}

export interface GameServerOptions<Intent, Message> {
  /** The game's id: its folder name and the URL path its UI is served at. */
  game: string;
  /** Name for log messages. */
  title: string;
  /** The game's folder; its UI is served from ui/dist inside it. */
  gameRoot: string;
  args: BackendArgs;
  engine: EngineConnection;
  /** Path of the UI's WebSocket on the HTTP port. */
  socketPath: string;
  /** Called for each UI connection with a function that sends it a message. */
  onClient(send: (message: Message) => void): ClientHandlers<Intent>;
  /** Reply to a message that isn't valid JSON. */
  malformed?: Message;
  /** Answers the game's own HTTP requests; returns false to leave one to the file server. */
  onRequest?(req: IncomingMessage, res: ServerResponse): boolean;
  /**
   * The game's models, served at /<game>/models/<name> for UIs that draw them, such as
   * the browser preview.
   */
  models?: ModelLibrary;
  /** UI artwork, searched in the shared asset folder then the game's own assets/ui. */
  images?: ImageLibrary;
  /** Called before the process exits. */
  onShutdown?(): void;
  /**
   * Listen on every network interface even when OpenSpace asks for this computer only
   * (--local): cluster nodes load pages from the master, where the backend runs.
   */
  listenOnNetwork?: boolean;
}

export function startGameServer<Intent, Message>(o: GameServerOptions<Intent, Message>): void {
  // Serve what OpenSpace asks for, plus the game's UI unless a directory claims it.
  const directoryList = [...o.args.directories];
  if (!directoryList.some((entry, i) => i % 2 === 0 && entry === o.game)) {
    directoryList.push(o.game, path.join(o.gameRoot, 'ui', 'dist'));
  }
  const endpoints = parseDirectories(directoryList);
  const handleStatic = createStaticHandler(endpoints, o.args.redirect || o.game);

  const http = createServer((req, res) => {
    if (o.onRequest?.(req, res)) return;
    const modelPrefix = `/${o.game}/models/`;
    const imagePrefix = `/${o.game}/images/`;
    const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
    if (o.images && pathname.startsWith(imagePrefix)) {
      const name = pathname.slice(imagePrefix.length);
      const file = o.images.find(name);
      if (file) serveFile(file, res, 'private, max-age=300').catch(() => res.writeHead(500).end());
      else res.writeHead(404).end('Not found');
      return;
    }
    if (o.models && pathname.startsWith(modelPrefix)) {
      // Only finished models: the shared folder also holds downloads and licences.
      const name = pathname.slice(modelPrefix.length);
      const found = name.toLowerCase().endsWith('.glb') ? o.models.find(name) : undefined;
      // Packed models are for OpenSpace alone; the browser preview shows placeholders.
      const file = found?.toLowerCase().endsWith('.glb') ? found : undefined;
      if (file) serveFile(file, res).catch(() => res.writeHead(500).end());
      else res.writeHead(404).end('Not found');
      return;
    }
    handleStatic(req, res).catch(() => res.writeHead(500).end());
  });

  const sockets = new WebSocketServer({ server: http, path: o.socketPath });
  sockets.on('connection', (socket) => {
    const send = (message: Message) => socket.send(JSON.stringify(message));
    const client = o.onClient(send);
    socket.on('message', (raw) => {
      let intent: Intent;
      try {
        intent = JSON.parse(raw.toString()) as Intent;
      }
      catch {
        if (o.malformed) send(o.malformed);
        return;
      }
      client.onIntent(intent);
    });
    socket.on('close', () => client.onClose());
  });

  const host = o.args.local && !o.listenOnNetwork ? '127.0.0.1' : undefined;
  http.listen(o.args.httpPort, host, () => {
    console.log(`${o.title} backend on http://${host ?? 'localhost'}:${o.args.httpPort}/${o.game}/`);
    for (const e of endpoints) console.log(`  /${e.name}/ -> ${e.dir}`);
    if (o.models) console.log(`  /${o.game}/models/ -> ${o.models.roots.join(', then ')}`);
    if (o.images) console.log(`  /${o.game}/images/ -> shared UI artwork or local placeholders`);
  });

  o.engine.on('connected', () => {
    console.log('Connected to OpenSpace');
    // Tell the WebGui module which directories are actually served, as the stock
    // backend does.
    o.engine.call('openspace.setPropertyValueSingle', [
      'Modules.WebGui.ServedDirectories',
      endpoints.flatMap((e) => [e.name, e.dir]),
    ]).catch(() => {});
  });
  o.engine.on('disconnected', () => {
    console.log('Disconnected from OpenSpace');
    if (o.args.autoClose) shutdown();
  });

  function shutdown(): void {
    o.onShutdown?.();
    o.engine.stop();
    sockets.close();
    http.close();
    process.exit(0);
  }
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
