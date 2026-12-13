// The window layout OpenSpace was started with (an SGCT configuration, such as the ones in
// common/config/windows). common/scripts/run.ps1 passes it to OpenSpace with --config and
// names it in GAMES_WINDOWS; OpenSpace starts the backend, which inherits that variable.

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

/** Names the window layout file. Unset for OpenSpace's own single window. */
export const WindowsVariable = 'GAMES_WINDOWS';
/** The layout the start scripts use when none is picked (also in run.ps1). */
export const DefaultWindowLayout = 'fullscreen';

export interface WindowLayout {
  /** The layout's file, or null for OpenSpace's own single window. */
  file: string | null;
  /** A window is tagged GUI: the game's UI has a window of its own, apart from the view. */
  separateGui: boolean;
  /**
   * The cluster's master computer, from the layout's serveraddress, when that is another
   * address than this computer's loopback one. The backend runs there, and cluster nodes
   * load pages from it. Null when everything runs on one computer.
   */
  clusterAddress: string | null;
}

const SingleWindow: WindowLayout = { file: null, separateGui: false, clusterAddress: null };
const Loopback = new Set(['localhost', '127.0.0.1', '::1']);

interface SgctConfig {
  serveraddress?: string;
  meta?: { name?: string; description?: string };
  nodes?: { windows?: { tags?: string[] }[] }[];
}

/** Reads a window layout's file, or OpenSpace's single window without one. */
export function readWindowLayout(file = process.env[WindowsVariable]): WindowLayout {
  if (!file) return SingleWindow;
  let config: SgctConfig;
  try {
    config = JSON.parse(readFileSync(file, 'utf8')) as SgctConfig;
  }
  catch (e) {
    console.warn(`Window layout ${file}: ${(e as Error).message}`);
    return SingleWindow;
  }
  return { ...parseWindowLayout(config), file: path.resolve(file) };
}

export function parseWindowLayout(config: SgctConfig): Omit<WindowLayout, 'file'> {
  const windows = (config.nodes ?? []).flatMap((n) => n.windows ?? []);
  const address = config.serveraddress?.trim().toLowerCase() ?? 'localhost';
  return {
    separateGui: windows.some((w) => w.tags?.includes('GUI')),
    clusterAddress: Loopback.has(address) ? null : address,
  };
}

/** A layout to pick, from a folder of them such as common/config/windows. */
export interface WindowLayoutChoice {
  /** Its file's name, without .json. */
  id: string;
  name: string;
  description: string;
}

/** The layouts in a folder, by name. */
export function listWindowLayouts(dir: string): WindowLayoutChoice[] {
  let files: string[];
  try {
    files = readdirSync(dir).filter((f) => f.endsWith('.json'));
  }
  catch {
    return [];
  }
  return files.flatMap((f) => {
    const id = f.slice(0, -'.json'.length);
    try {
      const { meta } = JSON.parse(readFileSync(path.join(dir, f), 'utf8')) as SgctConfig;
      return [{ id, name: meta?.name ?? id, description: meta?.description ?? '' }];
    }
    catch {
      return [];
    }
  }).sort((a, b) => a.name.localeCompare(b.name));
}

/** The id of the layout a file is, in that folder; null for a file elsewhere. */
export function layoutIdIn(dir: string, file: string | null): string | null {
  if (!file || path.resolve(path.dirname(file)) !== path.resolve(dir)) return null;
  return path.basename(file, '.json');
}
