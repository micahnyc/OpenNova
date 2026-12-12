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
  /**
   * For a licence that only allows the model built into the game, such as CGTrader's
   * Royalty Free: the game may use it, but releases ship it packed (npm run pack-models),
   * and its data must give a placeholder for builds without the pack key.
   */
  packed?: boolean;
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

/** Every object with a "model" key anywhere in a JSON value: the model and its placeholder. */
export function modelUses(value: unknown): { model: string; placeholder?: string }[] {
  if (Array.isArray(value)) return value.flatMap(modelUses);
  if (value === null || typeof value !== 'object') return [];
  const o = value as Record<string, unknown>;
  const own = typeof o['model'] === 'string'
    ? [{
        model: o['model'],
        placeholder: (o['placeholder'] as { model?: string } | undefined)?.model,
      }]
    : [];
  return [...own, ...Object.values(o).flatMap(modelUses)];
}

function dataFiles(dataDir: string): unknown[] {
  return readdirSync(dataDir)
    .filter((f) => f.endsWith('.json') && f !== 'credits.json')
    .map((f) => JSON.parse(readFileSync(path.join(dataDir, f), 'utf8')) as unknown);
}

/** The models a game's data files use, sorted, without repeats. */
export function modelsUsed(dataDir: string): string[] {
  return [...new Set(dataFiles(dataDir).flatMap(modelsIn))].sort();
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
  const uses = dataFiles(dataDir).flatMap(modelUses);
  for (const model of modelsUsed(dataDir)) {
    if (findModel(own, model)) continue;
    const credit = credits.get(model);
    if (!credit) {
      problems.push(`${model} has no credit: run "npm run credits"`);
    }
    else if (credit.packed) {
      const bare = uses.filter((u) => u.model === model && !(u.placeholder && findModel(own, u.placeholder)));
      if (bare.length) {
        problems.push(`${model} ships packed, so it needs a placeholder from assets/models `
          + 'for builds without the pack key');
      }
    }
    else if (!credit.redistributable) {
      problems.push(`${model} is under ${credit.license}, which doesn't let us share it in an `
        + 'open-source game; keep it out of the committed data, or record in credits.json that '
        + 'it may ship packed or that the artist gave permission (with "edited": true)');
    }
    else if (!credit.attribution.trim()) {
      problems.push(`${model} has an empty attribution`);
    }
  }
  return problems;
}
