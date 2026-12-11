// Free Star Trader backend. OpenSpace's WebGui module starts this in place of its stock
// backend (see @common/backend's parseBackendArgs for the command line). It can also run
// on its own (npm run dev:startrader) for UI work without the engine.

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  defaultSaveDir,
  EngineConnection,
  GameClock,
  parseBackendArgs,
  SaveStore,
  startGameServer,
} from '@common/backend';
import type { GameData, GameState, Intent, ServerMessage } from '@freestartrader/shared';
import { GameSocketPath } from '@freestartrader/shared';
import { SceneMirror } from './scene.js';
import { GameSession } from './session.js';

/** The game's id: its folder, web endpoint and save folder name. */
const Game = 'freestartrader';
// freestartrader/backend/src/main.ts in development, backend/dist/backend.js when built.
const gameRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = parseBackendArgs();
const dataDir = args.extra['data'] ?? path.join(gameRoot, 'data');
const saveDir = args.extra['saves'] ?? defaultSaveDir(Game);
const SaveVersion = 1;

async function main(): Promise<void> {
  const data = JSON.parse(await readFile(path.join(dataDir, 'game.json'), 'utf8')) as GameData;

  const engine = new EngineConnection(`ws://${args.wsAddress}:${args.wsPort}`);
  // Flight happens in real time: one simulated second per real second.
  const clock = new GameClock(engine, new Date(data.startTime), 1);
  const scene = new SceneMirror(engine, data, path.join(gameRoot, 'assets', 'models'));
  const session = new GameSession(
    data, engine, clock, new SaveStore<GameState>(saveDir, SaveVersion), scene,
  );

  startGameServer<Intent, ServerMessage>({
    game: Game,
    title: 'Free Star Trader',
    gameRoot,
    args,
    engine,
    socketPath: GameSocketPath,
    malformed: { type: 'error', message: 'Malformed message' },
    onClient: (send) => {
      const removeClient = session.addClient(send);
      return {
        onIntent: (intent) => {
          session.handle(intent, send).catch((e: Error) => {
            send({ type: 'error', message: e.message });
          });
        },
        onClose: removeClient,
      };
    },
    onShutdown: () => session.stop(),
  });

  engine.start();
  session.start();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
