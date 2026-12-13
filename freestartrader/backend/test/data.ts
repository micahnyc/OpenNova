import { fileURLToPath } from 'node:url';
import { loadGameData, StoryStore } from '../src/content.ts';

export const dir = fileURLToPath(new URL('../../data', import.meta.url));

/** The real game data and stories, so tests catch data mistakes too. */
export const data = await loadGameData(dir);
const loaded = await new StoryStore(`${dir}/stories`).load();
if (loaded.unreadable.length) throw new Error(loaded.unreadable.join('\n'));
export const stories = loaded.stories;

export const Start = new Date('2026-12-20T12:00:00Z');
