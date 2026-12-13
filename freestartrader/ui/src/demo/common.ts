// What the game session needs from @common/backend, for the online demo. The demo's
// Vite config puts this in that package's place; saves go to the browser's storage.

export { GameClock } from '../../../../common/backend/src/clock.js';
export { oneAtATime } from '../../../../common/backend/src/serial.js';

const SavePrefix = 'startrader-demo:save:';

export class SaveStore<T> {
  async save(slot: string, state: T): Promise<void> {
    localStorage.setItem(SavePrefix + slot, JSON.stringify(state));
  }

  async load(slot: string): Promise<T> {
    const saved = localStorage.getItem(SavePrefix + slot);
    if (saved === null) throw new Error(`There is no save called "${slot}"`);
    return JSON.parse(saved) as T;
  }

  async list(): Promise<string[]> {
    return Object.keys(localStorage)
      .filter((k) => k.startsWith(SavePrefix))
      .map((k) => k.slice(SavePrefix.length))
      .sort();
  }
}
