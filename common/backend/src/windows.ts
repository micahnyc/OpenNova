// The window layout OpenSpace was started with (an SGCT configuration, such as the ones in
// common/config/windows). common/scripts/run.ps1 passes it to OpenSpace with --config and
// names it in GAMES_WINDOWS; OpenSpace starts the backend, which inherits that variable.

import { readFileSync } from 'node:fs';

/** Names the window layout file. Unset for OpenSpace's own single window. */
export const WindowsVariable = 'GAMES_WINDOWS';

export interface WindowLayout {
  /** A window is tagged GUI: the game's UI has a window of its own, apart from the view. */
  separateGui: boolean;
  /**
   * The cluster's master computer, from the layout's serveraddress, when that is another
   * address than this computer's loopback one. The backend runs there, and cluster nodes
   * load pages from it. Null when everything runs on one computer.
   */
  clusterAddress: string | null;
}

const SingleWindow: WindowLayout = { separateGui: false, clusterAddress: null };
const Loopback = new Set(['localhost', '127.0.0.1', '::1']);

interface SgctConfig {
  serveraddress?: string;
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
  return parseWindowLayout(config);
}

export function parseWindowLayout(config: SgctConfig): WindowLayout {
  const windows = (config.nodes ?? []).flatMap((n) => n.windows ?? []);
  const address = config.serveraddress?.trim().toLowerCase() ?? 'localhost';
  return {
    separateGui: windows.some((w) => w.tags?.includes('GUI')),
    clusterAddress: Loopback.has(address) ? null : address,
  };
}
