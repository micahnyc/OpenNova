import { defineConfig } from 'vite';

export default defineConfig({
  // Served by the backend at /freestartrader/, so asset URLs must be relative.
  base: './',
  server: {
    // `npm run dev:ui` for hot reload; game messages go to a running backend.
    proxy: { '/game': { target: 'ws://localhost:4680', ws: true } },
  },
});
