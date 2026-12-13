// Where a game finds its models. Art we don't make ourselves stays out of the repository,
// in a shared folder named by the OPENNOVA_ASSET_DIR environment variable. A model is
// named by its path relative to that folder (for example
// "shipmodels/coolbaseship/converted/coolbaseship.glb") or to the game's own
// assets/models folder, which holds placeholder models anyone can use.
//
// Models licensed only for use inside the game are shipped packed (encrypted; see
// npm run pack-models) in the game's assets/packed folder, as <name>pack: a model named
// "ships/tug.glb" is found as assets/packed/ships/tug.glbpack when the .glb isn't there.

import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import type { Credit } from './credits.js';

/** The environment variable that names the shared asset folder. */
export const AssetDirVariable = 'OPENNOVA_ASSET_DIR';

/** The folders searched for models, in order: the shared folder, packed models, our own. */
export function modelRoots(gameRoot: string): string[] {
  const roots: string[] = [];
  const shared = process.env[AssetDirVariable]?.trim();
  if (shared) {
    if (existsSync(shared)) roots.push(path.resolve(shared));
    else console.warn(`${AssetDirVariable} is ${shared}, which doesn't exist; ignoring it`);
  }
  roots.push(path.join(gameRoot, 'assets', 'packed'), path.join(gameRoot, 'assets', 'models'));
  return roots;
}

/**
 * The absolute path of a model, from the first root that has it, or undefined. A name
 * that would leave its root (such as "../x.glb") is never found.
 */
export function findModel(roots: string[], name: string): string | undefined {
  const names = name.toLowerCase().endsWith('.glb') ? [name, `${name}pack`] : [name];
  for (const root of roots) {
    for (const n of names) {
      const file = path.resolve(root, n);
      if (!file.startsWith(root + path.sep)) continue;
      try {
        if (statSync(file).isFile()) return file;
      }
      catch {
        // Not in this root.
      }
    }
  }
  return undefined;
}

/**
 * The models a game may use. Our own (assets/models) always; any other only with a credit
 * whose licence allows it in the game (see creditProblems), so that a model dropped into
 * the shared folder without its licence info is never used. Logs why once per model.
 */
export class ModelLibrary {
  readonly roots: string[];
  private readonly own: string;
  private readonly warned = new Set<string>();

  constructor(gameRoot: string, private credits: Credit[]) {
    this.roots = modelRoots(gameRoot);
    this.own = path.join(gameRoot, 'assets', 'models');
  }

  /** The model's file, or undefined if it isn't found or the game may not use it. */
  find(name: string): string | undefined {
    const file = findModel(this.roots, name);
    if (!file) return this.refuse(name, `not found in ${this.roots.join(' or ')}`);
    if (file.startsWith(this.own + path.sep)) return file;
    const credit = this.credits.find((c) => c.model === name);
    if (!credit) {
      return this.refuse(name, 'it has no credit. Give its model folder info/licence.txt and '
        + 'info/url.txt, then run "npm run credits"');
    }
    if (!credit.redistributable && !credit.packed) {
      return this.refuse(name, `its licence, ${credit.license}, doesn't allow it in the game`);
    }
    return file;
  }

  private refuse(name: string, why: string): undefined {
    if (!this.warned.has(name)) console.warn(`Not using model ${name}: ${why}`);
    this.warned.add(name);
    return undefined;
  }
}

/** Image formats served to the game's UI. */
const ImageExtensions = new Set(['.avif', '.gif', '.jpeg', '.jpg', '.png', '.svg', '.webp']);

/**
 * UI artwork is kept outside GitHub in <OPENNOVA_ASSET_DIR>/<game>/ui. Small
 * game-owned images may live in assets/ui; missing artwork uses the checked-in
 * assets/ui/placeholders/missing.svg instead.
 */
export class ImageLibrary {
  private readonly shared: string | undefined;
  private readonly own: string;
  private readonly placeholder: string;
  private readonly warned = new Set<string>();

  constructor(gameRoot: string, game: string) {
    const shared = process.env[AssetDirVariable]?.trim();
    this.shared = shared && existsSync(shared) ? path.resolve(shared, game, 'ui') : undefined;
    if (shared && !existsSync(shared)) {
      console.warn(`${AssetDirVariable} is ${shared}, which doesn't exist; UI images will use placeholders`);
    }
    this.own = path.join(gameRoot, 'assets', 'ui');
    this.placeholder = path.join(this.own, 'placeholders', 'missing.svg');
  }

  /** Returns a local artwork file, or the checked-in generic placeholder. */
  find(name: string): string | undefined {
    const extension = path.extname(name).toLowerCase();
    if (!ImageExtensions.has(extension)) return undefined;
    const relative = path.normalize(name);
    if (path.isAbsolute(relative) || relative === '..' || relative.startsWith(`..${path.sep}`)) {
      return undefined;
    }
    for (const root of [this.shared, this.own]) {
      if (!root) continue;
      const file = path.resolve(root, relative);
      if (!file.startsWith(root + path.sep)) continue;
      try {
        if (statSync(file).isFile()) return file;
      }
      catch {
        // Try the next root.
      }
    }
    if (!this.warned.has(name)) {
      console.warn(`UI image "${name}" not found; using placeholder`);
      this.warned.add(name);
    }
    try {
      return statSync(this.placeholder).isFile() ? this.placeholder : undefined;
    }
    catch {
      return undefined;
    }
  }
}
