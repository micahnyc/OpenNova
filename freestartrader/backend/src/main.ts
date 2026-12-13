// Free Star Trader backend. OpenSpace's WebGui module starts this in place of its stock
// backend (see @common/backend's parseBackendArgs for the command line). It can also run
// on its own (npm run dev:startrader) for UI work without the engine.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  defaultSaveDir,
  EngineConnection,
  GameClock,
  ImageLibrary,
  ModelLibrary,
  layoutIdIn,
  listWindowLayouts,
  parseBackendArgs,
  readWindowLayout,
  SaveStore,
  startGameServer,
} from '@common/backend';
import type { GameState, Intent, ServerMessage } from '@freestartrader/shared';
import { GameSocketPath } from '@freestartrader/shared';
import { loadGalaxy, loadGameData, loadSolOrbits, playable, StoryStore } from './content.js';
import { createEditorApi } from './editorApi.js';
import { Hud } from './hud.js';
import { SceneMirror } from './scene.js';
import { GameSession } from './session.js';

/** The game's id: its folder, web endpoint and save folder name. */
const Game = 'freestartrader';
// freestartrader/backend/src/main.ts in development, backend/dist/backend.js when built.
const gameRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = parseBackendArgs();
const dataDir = args.extra['data'] ?? path.join(gameRoot, 'data');
const saveDir = args.extra['saves'] ?? defaultSaveDir(Game);
// How OpenSpace shows the game: one window, the UI in a window of its own, or a cluster.
const layout = readWindowLayout();
const windowsDir = path.join(gameRoot, '..', 'common', 'config', 'windows');

// Version 1 had no races or stories, and version 2 no visited star systems.
const SaveVersion = 3;
function upgradeSave(state: unknown): GameState {
  return {
    started: true,
    race: null,
    reputation: {},
    flags: [],
    stories: { active: [], done: {} },
    visitedSystems: ['sol'],
    ...(state as Omit<
      GameState, 'started' | 'race' | 'reputation' | 'flags' | 'stories' | 'visitedSystems'
    >),
  };
}

async function main(): Promise<void> {
  const data = await loadGameData(dataDir);
  const systems = await loadGalaxy(dataDir);

  const engine = new EngineConnection(`ws://${args.wsAddress}:${args.wsPort}`);
  // Flight happens in real time: one simulated second per real second.
  const clock = new GameClock(engine, new Date(data.startTime), 1);
  const models = new ModelLibrary(gameRoot, data.credits ?? []);
  const images = new ImageLibrary(gameRoot, Game);
  const solOrbits = await loadSolOrbits(
    path.join(gameRoot, '..', 'common', 'assets', 'solarsystem', 'orbits.asset'),
  ).catch((e: Error) => {
    console.warn(`System map: ${e.message}`);
    return null;
  });
  const scene = new SceneMirror(engine, data, models, systems, solOrbits);
  // HUD panels load the UI from here; on a cluster's other computers, from the master.
  const hud = new Hud(
    engine, layout, `http://${layout.clusterAddress ?? '127.0.0.1'}:${args.httpPort}/${Game}/`,
    path.join(path.dirname(saveDir), 'display.json'),
    { choices: listWindowLayouts(windowsDir), running: layoutIdIn(windowsDir, layout.file) },
  );
  await hud.load();
  const session = new GameSession(
    data, engine, clock, new SaveStore<GameState>(saveDir, SaveVersion, upgradeSave), scene,
    systems, hud,
  );

  const store = new StoryStore(path.join(dataDir, 'stories'));
  const reloadStories = async (): Promise<void> => {
    const { stories, unreadable } = await store.load();
    for (const problem of unreadable) console.warn(`Skipping story ${problem}`);
    session.setStories(playable(stories, data));
  };
  await reloadStories();

  startGameServer<Intent, ServerMessage>({
    game: Game,
    title: 'Free Star Trader',
    gameRoot,
    args,
    engine,
    socketPath: GameSocketPath,
    models,
    images,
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
    onRequest: createEditorApi({
      data, store, onChange: reloadStories, play: (id) => session.playStory(id),
    }),
    onShutdown: () => session.stop(),
    listenOnNetwork: layout.clusterAddress !== null,
  });
  if (layout.separateGui) console.log('Ship\'s computer: the UI has a window of its own');
  if (layout.clusterAddress) console.log(`Cluster: HUD pages load from ${layout.clusterAddress}`);
  const site = `http://localhost:${args.httpPort}/${Game}`;
  console.log(`Story editor: ${site}/editor.html`);
  console.log(`Game in a browser, without OpenSpace: ${site}/preview.html`);

  if (args.engine) engine.start();
  else console.log('Not connecting to OpenSpace (add --engine to drive its scene)');
  session.start();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
