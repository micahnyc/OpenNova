// Where a game finds its models. Art we don't make ourselves stays out of the repository,
// in a shared folder named by the OPENNOVA_ASSET_DIR environment variable. A model is
// named by its path relative to that folder (for example
// "shipmodels/coolbaseship/converted/coolbaseship.glb") or to the game's own
// assets/models folder, which holds placeholder models anyone can use.

import { existsSync, statSync } from 'node:fs';
import path from 'node:path';

/** The environment variable that names the shared asset folder. */
export const AssetDirVariable = 'OPENNOVA_ASSET_DIR';

/** The folders searched for models, in order: the shared folder, then the game's own. */
export function modelRoots(gameRoot: string): string[] {
  const roots: string[] = [];
  const shared = process.env[AssetDirVariable]?.trim();
  if (shared) {
    if (existsSync(shared)) roots.push(path.resolve(shared));
    else console.warn(`${AssetDirVariable} is ${shared}, which doesn't exist; ignoring it`);
  }
  roots.push(path.join(gameRoot, 'assets', 'models'));
  return roots;
}

/**
 * The absolute path of a model, from the first root that has it, or undefined. A name
 * that would leave its root (such as "../x.glb") is never found.
 */
export function findModel(roots: string[], name: string): string | undefined {
  for (const root of roots) {
    const file = path.resolve(root, name);
    if (!file.startsWith(root + path.sep)) continue;
    try {
      if (statSync(file).isFile()) return file;
    }
    catch {
      // Not in this root.
    }
  }
  return undefined;
}
