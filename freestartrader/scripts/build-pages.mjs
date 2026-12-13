// Puts together the GitHub Pages site in build/pages: the status page from docs/, and
// the online demo of the game and story editor in demo/. Run with npm run build:pages.

import { execSync } from 'node:child_process';
import { cpSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));

rmSync(`${root}build/pages`, { recursive: true, force: true });
cpSync(`${root}docs`, `${root}build/pages`, { recursive: true });
execSync('npx vite build --config vite.demo.config.ts', {
  cwd: `${root}freestartrader/ui`, stdio: 'inherit',
});
// Only the placeholder models that are in git. The game falls back to them when a model
// from the shared folder isn't there.
cpSync(`${root}freestartrader/assets/models`, `${root}build/pages/demo/models`, {
  recursive: true, filter: (from) => !from.endsWith('source'),
});
