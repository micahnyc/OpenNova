// Our changes to OpenSpace, kept as patch files in engine/patches (one commit each; see
// notes/openspace-patches.md). The build scripts apply them; after changing a commit,
// export them again.
//
// Usage:
//   node common/scripts/engine-patches.mjs apply [<OpenSpace folder>]
//   node common/scripts/engine-patches.mjs export
//
// apply   Puts the patches on the OpenSpace folder (default engine/OpenSpace) as commits.
//         For engine/OpenSpace they go on a branch named opennova, on top of the commit
//         this repository pins. For another folder, such as the mac port's copy of
//         OpenSpace, they go on top of the commit it is on when first patched, which is
//         tagged opennova-base. Does nothing if the patches are already there. Stops
//         rather than lose work: if the folder has commits that aren't in the patch
//         files, or changes not committed yet.
// export  Writes the commits on engine/OpenSpace's opennova branch, after the pinned
//         commit, back into engine/patches.

import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const Root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const Engine = path.join(Root, 'engine/OpenSpace');
const PatchDir = path.join(Root, 'engine/patches');
const BaseTag = 'opennova-base';
const Branch = 'opennova';

function git(dir, args, input) {
  return execFileSync('git', ['-C', dir, ...args], {
    encoding: 'utf8',
    input,
    stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'],
  }).trim();
}

function tryGit(dir, args) {
  try {
    return git(dir, args);
  } catch {
    return null;
  }
}

function patchFiles() {
  return readdirSync(PatchDir).filter((f) => f.endsWith('.patch')).sort()
    .map((f) => path.join(PatchDir, f));
}

/** Stable patch ids, in order: the same change gives the same id whatever its commit. */
function patchIds(dir, text) {
  if (!text.trim()) return [];
  return git(dir, ['patch-id', '--stable'], text).split('\n').filter(Boolean)
    .map((line) => line.split(' ')[0]);
}

/**
 * The upstream commit this repository pins engine/OpenSpace to. Read from the index, so
 * a pin that repin-mac-port.sh has staged but not yet committed counts.
 */
function pinnedCommit() {
  const entry = git(Root, ['ls-files', '--stage', '--', 'engine/OpenSpace']);
  return entry.split(/\s+/)[1];
}

function apply(dir) {
  const isEngine = path.resolve(dir) === Engine;
  let base;
  if (isEngine) {
    base = pinnedCommit();
  }
  else {
    base = tryGit(dir, ['rev-parse', '-q', '--verify', `refs/tags/${BaseTag}^{commit}`]);
    if (!base) {
      base = git(dir, ['rev-parse', 'HEAD']);
      git(dir, ['tag', BaseTag, base]);
    }
  }

  const files = patchFiles();
  const wanted = patchIds(dir, files.map((f) => readFileSync(f, 'utf8')).join('\n'));
  const head = git(dir, ['rev-parse', 'HEAD']);
  const onBase = tryGit(dir, ['merge-base', '--is-ancestor', base, head]) !== null;
  const have = onBase ? patchIds(dir, git(dir, ['log', '-p', '--reverse', '--format=commit %H', `${base}..${head}`])) : [];

  if (onBase && have.length === wanted.length && have.every((id, i) => id === wanted[i])) {
    console.log(`OpenSpace patches: ${files.length} already applied in ${dir}`);
    return;
  }
  // The opennova branch is rebuilt below, so check it too: `git submodule update` leaves
  // the folder off the branch, with any commits not yet exported still on it.
  let branchIds = [];
  if (isEngine && tryGit(dir, ['rev-parse', '-q', '--verify', `refs/heads/${Branch}`])) {
    const branchOnBase = tryGit(dir, ['merge-base', '--is-ancestor', base, Branch]) !== null;
    const range = branchOnBase ? `${base}..${Branch}` : `${git(dir, ['merge-base', base, Branch])}..${Branch}`;
    branchIds = patchIds(dir, git(dir, ['log', '-p', '--reverse', '--format=commit %H', range]));
  }
  const unsaved = [...new Set([...have, ...branchIds])].filter((id) => !wanted.includes(id));
  if (unsaved.length) {
    throw new Error(
      `${dir} has ${unsaved.length} commit(s) that aren't in engine/patches. Save them ` +
      'with "node common/scripts/engine-patches.mjs export", or remove them, then build again.',
    );
  }
  if (git(dir, ['status', '--porcelain', '--untracked-files=no'])) {
    throw new Error(`${dir} has changes that aren't committed. Commit or discard them first.`);
  }

  if (isEngine) {
    git(dir, ['-c', 'advice.detachedHead=false', 'switch', '-q', '-C', Branch, base]);
  }
  else {
    git(dir, ['reset', '-q', '--hard', base]);
  }
  // git am needs a committer; use a placeholder where none is set up, as on a fresh Mac.
  const who = tryGit(dir, ['config', 'user.name']) ? [] : ['-c', 'user.name=opennova', '-c', 'user.email=opennova@localhost'];
  for (const f of files) {
    try {
      git(dir, [...who, 'am', '-q', '--3way', f]);
    }
    catch (e) {
      tryGit(dir, ['am', '--abort']);
      throw new Error(
        `${path.basename(f)} doesn't apply to OpenSpace any more, probably because the engine ` +
        `moved. Rebase the patches onto it (see notes/openspace-patches.md).\n${e.stderr ?? e}`,
      );
    }
  }
  console.log(`OpenSpace patches: applied ${files.length} in ${dir}`);
}

function exportPatches() {
  const base = pinnedCommit();
  if (git(Engine, ['branch', '--show-current']) !== Branch) {
    throw new Error(`engine/OpenSpace isn't on the ${Branch} branch; nothing to export.`);
  }
  for (const f of patchFiles()) rmSync(f);
  mkdirSync(PatchDir, { recursive: true });
  // --zero-commit keeps the files the same when a commit is only rebased.
  git(Engine, ['format-patch', '-q', '--no-signature', '--zero-commit', '-o', PatchDir, `${base}..${Branch}`]);
  console.log(`Exported ${patchFiles().length} patch(es) to engine/patches`);
}

const [command, folder] = process.argv.slice(2);
try {
  if (command === 'apply') apply(folder ? path.resolve(folder) : Engine);
  else if (command === 'export') exportPatches();
  else {
    console.error('Usage: node common/scripts/engine-patches.mjs apply [<OpenSpace folder>] | export');
    process.exit(2);
  }
}
catch (e) {
  console.error(e.message);
  process.exit(1);
}
