// Free Lunar Base backend. OpenSpace's WebGui module starts this in place of its stock
// backend (see @common/backend's parseBackendArgs for the command line). It can also run
// on its own (npm run dev) for UI work without the engine.

import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import {
  createStaticHandler,
  defaultSaveDir,
  EngineConnection,
  GameClock,
  parseBackendArgs,
  parseDirectories,
  SaveStore,
} from '@common/backend';
import { GameSocketPath, type GameState, type Intent, type ServerMessage } from '@freelunarbase/shared';
import type { GameData } from './game/rules.js';
import { GameSession } from './session.js';

/** The game's id: its folder, web endpoint and save folder name. */
const Game = 'freelunarbase';
// freelunarbase/backend/src/main.ts in development, backend/dist/backend.js when built.
const gameRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = parseBackendArgs();
const dataDir = args.extra['data'] ?? path.join(gameRoot, 'data');
const saveDir = args.extra['saves'] ?? defaultSaveDir(Game);

// Version 1 counted ticks; version 2 records simulated time.
const SaveVersion = 2;
const DefaultStartTime = '2026-12-17T16:00:00.000Z';
function upgradeSave(state: unknown, version: number): GameState {
  if (version === 1) {
    // Ticks had no fixed length; start the base at the default time instead.
    const { tick: _tick, ...rest } = state as GameState & { tick?: number };
    return { ...rest, time: DefaultStartTime, elapsedDays: 0 };
  }
  throw new Error(`Cannot upgrade a version ${version} save`);
}

async function main(): Promise<void> {
  const data = JSON.parse(
    await readFile(path.join(dataDir, 'modules.json'), 'utf8'),
  ) as GameData;

  // Serve what OpenSpace asks for, plus our own UI unless a directory already claims it.
  const directoryList = [...args.directories];
  if (!directoryList.some((entry, i) => i % 2 === 0 && entry === Game)) {
    directoryList.push(Game, path.join(gameRoot, 'ui', 'dist'));
  }
  const endpoints = parseDirectories(directoryList);
  const handleStatic = createStaticHandler(endpoints, args.redirect || Game);

  const engine = new EngineConnection(`ws://${args.wsAddress}:${args.wsPort}`);
  // Simulated seconds per real second until OpenSpace reports its own speed.
  const InitialSpeed = 3600;
  const clock = new GameClock(engine, new Date(data.startTime ?? Date.now()), InitialSpeed);
  const session = new GameSession(
    data,
    engine,
    clock,
    new SaveStore<GameState>(saveDir, SaveVersion, upgradeSave),
    path.join(gameRoot, 'assets', 'models'),
  );

  const http = createServer((req, res) => {
    handleStatic(req, res).catch(() => res.writeHead(500).end());
  });
  const sockets = new WebSocketServer({ server: http, path: GameSocketPath });
  sockets.on('connection', (socket) => {
    const send = (message: ServerMessage) => socket.send(JSON.stringify(message));
    const removeClient = session.addClient(send);
    socket.on('message', (raw) => {
      let intent: Intent;
      try {
        intent = JSON.parse(raw.toString()) as Intent;
      }
      catch {
        send({ type: 'error', message: 'Malformed message' });
        return;
      }
      session.handle(intent, send).catch((e: Error) => {
        send({ type: 'error', message: e.message });
      });
    });
    socket.on('close', removeClient);
  });

  const port = args.httpPort;
  const host = args.local ? '127.0.0.1' : undefined;
  http.listen(port, host, () => {
    console.log(`Free Lunar Base backend on http://${host ?? 'localhost'}:${port}/${Game}/`);
    for (const e of endpoints) console.log(`  /${e.name}/ -> ${e.dir}`);
  });

  engine.on('connected', () => {
    console.log('Connected to OpenSpace');
    // Tell the WebGui module which directories are actually served, as the stock
    // backend does.
    engine.call('openspace.setPropertyValueSingle', [
      'Modules.WebGui.ServedDirectories',
      endpoints.flatMap((e) => [e.name, e.dir]),
    ]).catch(() => {});
  });
  engine.on('disconnected', () => {
    console.log('Disconnected from OpenSpace');
    if (args.autoClose) shutdown();
  });

  function shutdown(): void {
    session.stop();
    engine.stop();
    sockets.close();
    http.close();
    process.exit(0);
  }
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  engine.start();
  session.start();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
