// Game content on disk: the data files the game starts from, and the stories the editor
// reads and writes. Each story is its own file in data/stories, named by its id, so
// writers' changes show up as small, separate diffs in git.

import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  checkStory, type GameData, isStoryShape, type StarSystem, type Story, StoryIdPattern,
  systemsFromExoplanetCsv,
} from '@freestartrader/shared';

async function readJson(...parts: string[]): Promise<unknown> {
  const file = path.join(...parts);
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  }
  catch (e) {
    throw new Error(`Could not read ${file}: ${(e as Error).message}`);
  }
}

export async function loadGameData(dataDir: string): Promise<GameData> {
  const [game, races, factions, credits] = await Promise.all([
    readJson(dataDir, 'game.json'),
    readJson(dataDir, 'races.json'),
    readJson(dataDir, 'factions.json'),
    readJson(dataDir, 'credits.json').catch(() => ({ models: [] })),
  ]);
  return {
    ...(game as object), races, factions, credits: (credits as { models: unknown[] }).models,
  } as GameData;
}

/** The star systems: Sol and the known exoplanet systems in data/exoplanets.csv. */
export async function loadGalaxy(dataDir: string): Promise<StarSystem[]> {
  const file = path.join(dataDir, 'exoplanets.csv');
  try {
    return systemsFromExoplanetCsv(await readFile(file, 'utf8'));
  }
  catch (e) {
    throw new Error(`Could not read ${file}: ${(e as Error).message}`);
  }
}

export class StoryStore {
  constructor(private readonly dir: string) {}

  private file(id: string): string {
    if (!StoryIdPattern.test(id)) throw new Error(`"${id}" is not a valid story id`);
    return path.join(this.dir, `${id}.json`);
  }

  /** Every readable story, and what was wrong with the files that weren't. */
  async load(): Promise<{ stories: Story[]; unreadable: string[] }> {
    let files: string[];
    try {
      files = (await readdir(this.dir)).filter((f) => f.endsWith('.json')).sort();
    }
    catch {
      return { stories: [], unreadable: [] };
    }
    const stories: Story[] = [];
    const unreadable: string[] = [];
    for (const f of files) {
      try {
        const v = JSON.parse(await readFile(path.join(this.dir, f), 'utf8')) as unknown;
        if (!isStoryShape(v)) throw new Error('it is not in the story format');
        if (`${v.id}.json` !== f) throw new Error(`its id is "${v.id}", not its file name`);
        stories.push(v);
      }
      catch (e) {
        unreadable.push(`${f}: ${(e as Error).message}`);
      }
    }
    return { stories, unreadable };
  }

  async save(story: Story): Promise<void> {
    const file = this.file(story.id);
    await mkdir(this.dir, { recursive: true });
    // Write beside and swap in, so a crash can't leave half a story behind.
    await writeFile(`${file}.tmp`, `${JSON.stringify(story, null, 2)}\n`);
    await rename(`${file}.tmp`, file);
  }

  async remove(id: string): Promise<void> {
    await rm(this.file(id), { force: true });
  }
}

/** The stories fit to run in the game: those without problems. */
export function playable(stories: Story[], data: GameData): Story[] {
  const ids = stories.map((s) => s.id);
  return stories.filter((s) => checkStory(s, data, ids).length === 0);
}
