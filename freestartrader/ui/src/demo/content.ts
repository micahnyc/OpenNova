// Game data and stories for the online demo: the files in freestartrader/data as they
// were when the site was built, plus this browser's own changes to the stories.

import { checkStory, type GameData, isStoryShape, type Story } from '@freestartrader/shared';
import credits from '../../../data/credits.json';
import factions from '../../../data/factions.json';
import game from '../../../data/game.json';
import races from '../../../data/races.json';

export const data = { ...game, races, factions, credits: credits.models } as unknown as GameData;

const published = Object.values(
  import.meta.glob('../../../data/stories/*.json', { eager: true, import: 'default' }),
) as Story[];

/** Stories changed in this browser, by id; null for one deleted here. */
const ChangesKey = 'startrader-demo:stories';
type Changes = Record<string, Story | null>;

const changes = (): Changes => JSON.parse(localStorage.getItem(ChangesKey) ?? '{}') as Changes;

export function setStory(id: string, story: Story | null): void {
  localStorage.setItem(ChangesKey, JSON.stringify({ ...changes(), [id]: story }));
}

export function loadStories(): Story[] {
  const all: Changes = Object.fromEntries(published.map((s) => [s.id, s]));
  return Object.values({ ...all, ...changes() })
    .filter(isStoryShape)
    .sort((a, b) => a.id.localeCompare(b.id));
}

/** The stories fit to run in the game: those without problems. */
export function playableStories(): Story[] {
  const stories = loadStories();
  const ids = stories.map((s) => s.id);
  return stories.filter((s) => checkStory(s, data, ids).length === 0);
}

/** What the editor and a game in another tab say to each other. */
export type DemoMessage =
  | { type: 'storiesChanged' }
  | { type: 'play'; id: string }
  | { type: 'played'; problem: string | null };

export const openChannel = (): BroadcastChannel => new BroadcastChannel('startrader-demo');

/** A line saying this is the demo, so nobody expects their work to be kept. */
export function showBanner(text: string): void {
  const banner = document.createElement('div');
  banner.textContent = text;
  banner.style.cssText = 'position:fixed;left:50%;bottom:0;transform:translateX(-50%);'
    + 'z-index:1000;padding:2px 10px;background:#3a2c08;color:#ffd58a;'
    + 'font:12px system-ui,sans-serif;white-space:nowrap;pointer-events:none';
  document.body.append(banner);
}
