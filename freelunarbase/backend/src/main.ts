// Free Lunar Base backend. OpenSpace's WebGui module starts this in place of its stock
// backend (see @common/backend's parseBackendArgs for the command line). It can also run
// on its own (npm run dev) for UI work without the engine.

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  defaultSaveDir,
  EngineConnection,
  GameClock,
  ModelLibrary,
  readCredits,
  parseBackendArgs,
  SaveStore,
  startGameServer,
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

  const engine = new EngineConnection(`ws://${args.wsAddress}:${args.wsPort}`);
  // Simulated seconds per real second until OpenSpace reports its own speed.
  const InitialSpeed = 3600;
  const clock = new GameClock(engine, new Date(data.startTime ?? Date.now()), InitialSpeed);
  const session = new GameSession(
    data,
    engine,
    clock,
    new SaveStore<GameState>(saveDir, SaveVersion, upgradeSave),
    new ModelLibrary(gameRoot, readCredits(dataDir).models),
  );

  startGameServer<Intent, ServerMessage>({
    game: Game,
    title: 'Free Lunar Base',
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

  if (args.engine) engine.start();
  else console.log('Not connecting to OpenSpace (add --engine to drive its scene)');
  session.start();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
