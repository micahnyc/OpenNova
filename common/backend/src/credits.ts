// Credits for art the games use that we didn't make. Each game keeps them in
// data/credits.json, written by `npm run credits` from the info/ folder next to each
// model in the shared asset folder (see README.md), and shows them on its Credits screen.
// Our own placeholder models in <game>/assets/models are MIT with the code and need none.

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { findModel } from './assets.js';

export interface Credit {
  /** The model as the game's data names it. */
  model: string;
  title: string | null;
  author: string | null;
  /** Where the model came from. */
  source: string | null;
  /** SPDX licence id, such as CC-BY-4.0, or LicenseRef-<name> for others. */
  license: string;
  licenseUrl: string | null;
  /**
   * Whether the licence lets anyone copy and share the model, as an open-source game
   * needs. Non-commercial and no-derivatives licences don't, by the project's rule.
   */
  redistributable: boolean;
  /** The line shown on the Credits screen. */
  attribution: string;
}

export interface CreditsFile {
  models: Credit[];
}

/** Every value of a "model" key anywhere in a JSON value. */
export function modelsIn(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(modelsIn);
  if (value === null || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, v]) =>
    key === 'model' && typeof v === 'string' ? [v] : modelsIn(v));
}

/** The models a game's data files use, sorted, without repeats. */
export function modelsUsed(dataDir: string): string[] {
  const used = new Set<string>();
  for (const file of readdirSync(dataDir)) {
    if (!file.endsWith('.json') || file === 'credits.json') continue;
    for (const m of modelsIn(JSON.parse(readFileSync(path.join(dataDir, file), 'utf8')))) used.add(m);
  }
  return [...used].sort();
}

export function readCredits(dataDir: string): CreditsFile {
  try {
    return JSON.parse(readFileSync(path.join(dataDir, 'credits.json'), 'utf8')) as CreditsFile;
  }
  catch {
    return { models: [] };
  }
}

/**
 * What's wrong with a game's credits: models from outside the repository that have no
 * credit, or whose licence doesn't let us share them. Needs no shared asset folder.
 */
export function creditProblems(dataDir: string, gameRoot: string): string[] {
  const own = [path.join(gameRoot, 'assets', 'models')];
  const credits = new Map(readCredits(dataDir).models.map((c) => [c.model, c]));
  const problems: string[] = [];
  for (const model of modelsUsed(dataDir)) {
    if (findModel(own, model)) continue;
    const credit = credits.get(model);
    if (!credit) {
      problems.push(`${model} has no credit: run "npm run credits"`);
    }
    else if (!credit.redistributable) {
      problems.push(`${model} is under ${credit.license}, which doesn't let us share it in an `
        + 'open-source game; keep it out of the committed data, or get permission and say so in credits.json');
    }
    else if (!credit.attribution.trim()) {
      problems.push(`${model} has an empty attribution`);
    }
  }
  return problems;
}
