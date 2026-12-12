// Reading a model's licence from the shared asset folder. Every model there has a folder
// of its own with an info/ folder beside the download, holding licence.txt (the licence
// as the site gave it; Sketchfab's credit line will do, also as credits.txt) and url.txt
// (where the model came from). For CGTrader, credits.txt can hold the designer's page. The games won't use a
// model without them; see creditProblems and ModelLibrary.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { Credit } from './credits.js';

/** SPDX ids for Creative Commons licence links; true if an open-source game may ship it. */
function creativeCommons(url: string): { license: string; redistributable: boolean } | undefined {
  if (/creativecommons\.org\/publicdomain\/zero\/1\.0/i.test(url)) {
    return { license: 'CC0-1.0', redistributable: true };
  }
  const m = /creativecommons\.org\/licenses\/([a-z-]+)\/(\d\.\d)/i.exec(url);
  if (!m) return undefined;
  const kind = m[1]!.toLowerCase();
  return {
    license: `CC-${kind.toUpperCase()}-${m[2]}`,
    redistributable: kind === 'by' || kind === 'by-sa',
  };
}

function readInfo(folder: string, ...names: string[]): string {
  for (const name of names) {
    const file = path.join(folder, 'info', name);
    if (existsSync(file)) return readFileSync(file, 'utf8').trim();
  }
  return '';
}

/** The model folder a file belongs to: the parent of converted/, or the file's folder. */
export function modelFolderOf(file: string): string {
  const folder = path.dirname(file);
  return path.basename(folder).toLowerCase() === 'converted' ? path.dirname(folder) : folder;
}

/**
 * A credit for a model, from its folder's info/, or what's missing. A licence counts only
 * if it is understood: Sketchfab's licence line, a Creative Commons link, or CGTrader's
 * Royalty Free licence. Anything else needs a person to read it and write the credit.
 */
export function creditFromInfo(model: string, folder: string):
  { credit: Credit; problem?: undefined } | { credit?: undefined; problem: string }
{
  const licence = readInfo(folder, 'licence.txt', 'license.txt', 'credits.txt');
  const designer = /cgtrader\.com\/designers\/([^/?#\s]+)/i
    .exec(readInfo(folder, 'credits.txt'))?.[1] ?? null;
  const url = readInfo(folder, 'url.txt').split(/\s+/)[0] || null;
  const name = path.basename(folder);
  if (!licence) return { problem: `${name} has no info/licence.txt (or credits.txt)` };
  if (!url) return { problem: `${name} has no info/url.txt saying where it came from` };

  // Sketchfab: "Title" (https://skfb.ly/...) by Author is licensed under Name (link).
  const sketchfab = /^"(.+?)"\s*\((\S+?)\)\s+by\s+(.+?)\s+is licensed under\s+(.+?)\s*\((\S+?)\)/s
    .exec(licence);
  if (sketchfab) {
    const [, rawTitle, , author, licenceName, licenseUrl] = sketchfab;
    const title = rawTitle!.replace(/\s+/g, ' ').trim();
    const cc = creativeCommons(licenseUrl!);
    if (!cc) return { problem: `${name}: "${licenceName}" isn't a licence the games know` };
    return {
      credit: {
        model,
        title,
        author: author!.trim(),
        source: url,
        license: cc.license,
        licenseUrl: licenseUrl!,
        redistributable: cc.redistributable,
        attribution: `"${title}" by ${author!.trim()}, ${cc.license.replace(/-/g, ' ')}. `
          + 'Converted to glTF, with smaller textures.',
      },
    };
  }

  // CGTrader's Royalty Free licence allows the model only built into a product, where
  // users can't extract it: the game may use it, packed. Its terms are at
  // https://www.cgtrader.com/pages/terms-and-conditions (section 21A).
  if (/^Royalty Free License/i.test(licence) && /incorporated into the product/i.test(licence)) {
    return {
      credit: {
        model,
        title: name,
        author: designer,
        source: url,
        license: 'LicenseRef-CGTrader-Royalty-Free',
        licenseUrl: 'https://www.cgtrader.com/pages/terms-and-conditions',
        redistributable: false,
        packed: true,
        attribution: `${name}${designer ? ` by ${designer}` : ''}, from CGTrader, `
          + 'under its Royalty Free licence.',
      },
    };
  }

  // A bare Creative Commons link, such as from another site.
  const cc = creativeCommons(licence);
  if (cc) {
    return {
      credit: {
        model,
        title: name,
        author: null,
        source: url,
        license: cc.license,
        licenseUrl: licence.match(/https?:\/\/\S+/)?.[0] ?? null,
        redistributable: cc.redistributable,
        attribution: `${name} (${url}), ${cc.license.replace(/-/g, ' ')}.`,
      },
    };
  }
  return {
    problem: `${name}: its licence.txt isn't one the games know; a person needs to read it `
      + 'and write the credit in credits.json by hand, with "edited": true',
  };
}

/**
 * Every model folder in the shared folder (one with a model file, or a converted/ or
 * info/ folder) and what's wrong with its licence info, if anything.
 */
export function auditAssetFolder(root: string): { folder: string; problem?: string }[] {
  const ModelFile = /\.(fbx|gltf|glb|obj|dae|blend|stl|ply)$/i;
  const results: { folder: string; problem?: string }[] = [];
  const visit = (dir: string): void => {
    const entries = readdirSync(dir, { withFileTypes: true });
    const isModel = entries.some((e) => (e.isDirectory() && /^(info|converted)$/i.test(e.name))
      || (e.isFile() && ModelFile.test(e.name)));
    if (isModel) {
      const { problem } = creditFromInfo('', dir);
      results.push({ folder: dir, problem });
      return;
    }
    for (const e of entries) if (e.isDirectory()) visit(path.join(dir, e.name));
  };
  for (const e of readdirSync(root, { withFileTypes: true })) {
    if (e.isDirectory() && e.name !== 'keys') visit(path.join(root, e.name));
  }
  return results;
}
