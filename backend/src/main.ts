// OpenNova backend. OpenSpace's WebGui module starts this in place of its stock backend:
//
//   node backend.js --directories "[...]" [--redirect <endpoint>] --http-port 4680
//                   --ws-address localhost --ws-port 4682 --auto-close --local
//
// It can also run on its own (npm run dev) for UI work without the engine.

import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { WebSocketServer } from 'ws';
import { GameSocketPath, type Intent, type ServerMessage } from '@opennova/shared';
import { GameClock } from './clock.js';
import { EngineConnection } from './engine.js';
import type { GameData } from './game/rules.js';
import { defaultSaveDir, SaveStore } from './saves.js';
import { GameSession } from './session.js';
import { createStaticHandler, parseDirectories } from './static.js';

// backend/src/main.ts in development, backend/dist/backend.js when built.
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const GameEndpoint = 'opennova';

const { values: args } = parseArgs({
  strict: false,
  options: {
    'directories': { type: 'string' },
    'redirect': { type: 'string' },
    'http-port': { type: 'string', default: '4680' },
    'ws-address': { type: 'string', default: 'localhost' },
    'ws-port': { type: 'string', default: '4682' },
    'auto-close': { type: 'boolean', default: false },
    'local': { type: 'boolean', default: false },
    'data': { type: 'string', default: path.join(repoRoot, 'data') },
    'saves': { type: 'string', default: defaultSaveDir() },
  },
});

function arg(name: string): string {
  const value = args[name];
  return typeof value === 'string' ? value : '';
}

async function main(): Promise<void> {
  const data = JSON.parse(
    await readFile(path.join(arg('data'), 'lunarbase', 'modules.json'), 'utf8'),
  ) as GameData;

  // Serve what OpenSpace asks for, plus our own UI unless a directory already claims it.
  const directoryList: string[] = arg('directories') ? JSON.parse(arg('directories')) : [];
  if (!directoryList.some((entry, i) => i % 2 === 0 && entry === GameEndpoint)) {
    directoryList.push(GameEndpoint, path.join(repoRoot, 'ui', 'dist'));
  }
  const endpoints = parseDirectories(directoryList);
  const handleStatic = createStaticHandler(endpoints, arg('redirect') || GameEndpoint);

  const engine = new EngineConnection(`ws://${arg('ws-address')}:${arg('ws-port')}`);
  // Simulated seconds per real second until OpenSpace reports its own speed.
  const InitialSpeed = 3600;
  const clock = new GameClock(engine, new Date(data.startTime ?? Date.now()), InitialSpeed);
  const session = new GameSession(
    data, engine, clock, new SaveStore(arg('saves')), path.join(repoRoot, 'assets', 'models'),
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

  const port = Number(arg('http-port'));
  const host = args['local'] ? '127.0.0.1' : undefined;
  http.listen(port, host, () => {
    console.log(`OpenNova backend on http://${host ?? 'localhost'}:${port}/${GameEndpoint}/`);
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
    if (args['auto-close']) shutdown();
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
