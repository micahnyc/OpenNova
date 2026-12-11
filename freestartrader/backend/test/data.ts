import { readFileSync } from 'node:fs';
import type { GameData } from '@freestartrader/shared';

/** The real game data, so tests catch data mistakes too. */
export const data = JSON.parse(
  readFileSync(new URL('../../data/game.json', import.meta.url), 'utf8'),
) as GameData;

export const Start = new Date('2026-12-20T12:00:00Z');
