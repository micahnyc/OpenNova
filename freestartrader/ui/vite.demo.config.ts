// The online demo: the game preview and story editor as a static site, with no backend
// (see src/demo). Built into the GitHub Pages site by scripts/build-pages.mjs.

import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const file = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  base: './',
  resolve: {
    alias: {
      '@common/backend': file('src/demo/common.ts'),
      'node:events': file('src/demo/events.ts'),
    },
  },
  plugins: [{
    name: 'demo-entries',
    // The same pages as the real game, started by the demo's scripts instead.
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => html
        .replace('./src/main.ts', './src/demo/preview.ts')
        .replace('./src/editor.ts', './src/demo/editor.ts'),
    },
  }],
  build: {
    outDir: file('../../build/pages/demo'),
    emptyOutDir: true,
    target: 'es2022',
    rollupOptions: { input: ['preview.html', 'editor.html'].map(file) },
    chunkSizeWarningLimit: 800,
  },
});
