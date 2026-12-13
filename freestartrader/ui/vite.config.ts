import { defineConfig } from 'vite';

export default defineConfig({
  // Copy the tiny checked-in fallback artwork into ui/dist; large art stays external.
  publicDir: '../assets/ui',
  // Served by the backend at /freestartrader/, so asset URLs must be relative.
  base: './',
  build: {
    rollupOptions: {
      // The game overlay, the same game with a 3D view for browsers, and the story editor.
      input: ['index.html', 'preview.html', 'editor.html'],
    },
    // three.js is one large file; only the preview loads it.
    chunkSizeWarningLimit: 800,
  },
  server: {
    // `npm run dev -w freestartrader/ui` for hot reload, with a backend running.
    proxy: {
      '/game': { target: 'ws://localhost:7720', ws: true },
      '/api': { target: 'http://localhost:7720' },
      '/models': {
        target: 'http://localhost:7720',
        rewrite: (p) => `/freestartrader${p}`,
      },
      '/images': {
        target: 'http://localhost:7720',
        rewrite: (p) => `/freestartrader${p}`,
      },
    },
  },
});
