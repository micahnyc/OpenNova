// Game content on disk: the data files the game starts from, and the stories the editor
// reads and writes. Each story is its own file in data/stories, named by its id, so
// writers' changes show up as small, separate diffs in git.

import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  checkStory, type GameData, isStoryShape, type Orbit, type StarSystem, type Story,
  StoryIdPattern, systemsFromExoplanetCsv,
} from '@freestartrader/shared';
import type { SolOrbits } from './systemMap.js';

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

/**
 * Sol's planets and the Moon for the system map, from the Kepler elements in
 * common/assets/solarsystem/orbits.asset, so the map and the scene agree.
 */
export async function loadSolOrbits(file: string): Promise<SolOrbits> {
  const text = await readFile(file, 'utf8');
  const field = (block: string, name: string): number => {
    const m = new RegExp(`${name}\\s*=\\s*(-?[\\d.eE+-]+)`).exec(block);
    if (!m) throw new Error(`${file}: no ${name} in "${block.slice(0, 40)}"`);
    return Number(m[1]);
  };
  // OpenSpace's "2026 JAN 01 12:00:00" to ISO 8601, which KeplerTranslation also reads.
  const epoch = (name: string): string => {
    const m = new RegExp(`local ${name} = "(\\d{4}) (\\w{3}) (\\d{2}) ([\\d:]+)"`).exec(text);
    if (!m) throw new Error(`${file}: no ${name}`);
    const month = 'JANFEBMARAPRMAYJUNJULAUGSEPOCTNOVDEC'.indexOf(m[2]!) / 3 + 1;
    return `${m[1]}-${String(month).padStart(2, '0')}-${m[3]}T${m[4]}`;
  };
  const orbit = (block: string, au: number, at: string): Orbit => ({
    semiMajorAxis: au,
    eccentricity: field(block, 'Eccentricity'),
    inclination: field(block, 'Inclination'),
    ascendingNode: field(block, 'AscendingNode'),
    argumentOfPeriapsis: field(block, 'ArgumentOfPeriapsis'),
    meanAnomaly: field(block, 'MeanAnomaly'),
    epoch: at,
    period: field(block, 'PeriodDays'),
  });
  const planetEpoch = epoch('Epoch');
  const planets = [...text.matchAll(/^\s+(\w+) = \{ (SemiMajorAxisAU[^}]*)\}/gm)]
    .map(([, name, block]) => ({
      name: name!, orbit: orbit(block!, field(block!, 'SemiMajorAxisAU'), planetEpoch),
    }));
  const moon = /local Moon = \{([^}]*)\}/.exec(text)?.[1];
  if (planets.length !== 8 || !moon) throw new Error(`${file}: expected 8 planets and the Moon`);
  return {
    planets,
    moon: orbit(moon, field(moon, 'SemiMajorAxisKm') / 149597870.7, epoch('MoonEpoch')),
  };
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
