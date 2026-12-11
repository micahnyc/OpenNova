import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';
import type { GameState } from '@opennova/shared';

// Version 1 counted ticks; version 2 records simulated time.
const SaveVersion = 2;
const DefaultStartTime = '2026-12-17T16:00:00.000Z';
const SlotPattern = /^[A-Za-z0-9 _-]{1,40}$/;

interface SaveFile {
  version: number;
  savedAt: string;
  state: GameState;
}

export function defaultSaveDir(): string {
  const base = process.env.APPDATA ?? path.join(homedir(), '.local', 'share');
  return path.join(base, 'OpenNova', 'saves');
}

export class SaveStore {
  constructor(private readonly dir: string) {}

  private file(slot: string): string {
    if (!SlotPattern.test(slot)) {
      throw new Error('Save names may use letters, digits, spaces, - and _ (up to 40)');
    }
    return path.join(this.dir, `${slot}.json`);
  }

  async save(slot: string, state: GameState): Promise<void> {
    const file = this.file(slot);
    await mkdir(this.dir, { recursive: true });
    const content: SaveFile = { version: SaveVersion, savedAt: new Date().toISOString(), state };
    await writeFile(file, JSON.stringify(content, null, 2));
  }

  async load(slot: string): Promise<GameState> {
    const content = JSON.parse(await readFile(this.file(slot), 'utf8')) as SaveFile;
    if (content.version === 1) {
      // Ticks had no fixed length; start the base at the default time instead.
      const { tick: _tick, ...rest } = content.state as GameState & { tick?: number };
      return { ...rest, time: DefaultStartTime, elapsedDays: 0 };
    }
    if (content.version !== SaveVersion) {
      throw new Error(`Save "${slot}" has unsupported version ${content.version}`);
    }
    return content.state;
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
