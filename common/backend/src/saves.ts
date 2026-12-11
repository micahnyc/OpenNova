// Save slots as JSON files, with a version number so a game can upgrade old saves.

import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';

const SlotPattern = /^[A-Za-z0-9 _-]{1,40}$/;

interface SaveFile<T> {
  version: number;
  savedAt: string;
  state: T;
}

/** Turns a save's state from an older version into the current one. */
export type SaveUpgrade<T> = (state: unknown, version: number) => T;

/** Per-user save folder for a game, e.g. %APPDATA%\freelunarbase\saves. */
export function defaultSaveDir(game: string): string {
  const base = process.env.APPDATA ?? path.join(homedir(), '.local', 'share');
  return path.join(base, game, 'saves');
}

export class SaveStore<T> {
  constructor(
    private readonly dir: string,
    private readonly version: number,
    private readonly upgrade?: SaveUpgrade<T>,
  ) {}

  private file(slot: string): string {
    if (!SlotPattern.test(slot)) {
      throw new Error('Save names may use letters, digits, spaces, - and _ (up to 40)');
    }
    return path.join(this.dir, `${slot}.json`);
  }

  async save(slot: string, state: T): Promise<void> {
    const file = this.file(slot);
    await mkdir(this.dir, { recursive: true });
    const content: SaveFile<T> = {
      version: this.version, savedAt: new Date().toISOString(), state,
    };
    await writeFile(file, JSON.stringify(content, null, 2));
  }

  async load(slot: string): Promise<T> {
    const content = JSON.parse(await readFile(this.file(slot), 'utf8')) as SaveFile<unknown>;
    if (content.version === this.version) return content.state as T;
    if (content.version < this.version && this.upgrade) {
      return this.upgrade(content.state, content.version);
    }
    throw new Error(`Save "${slot}" has unsupported version ${content.version}`);
  }

  async list(): Promise<string[]> {
    try {
      const files = await readdir(this.dir);
      return files.filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort();
    }
    catch {
      return [];
    }
  }
}
