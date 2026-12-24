import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import { assetManifest } from './assetManifest';

/** Local private server (npm run dev:server). In production the hosting proxy does this job. */
const SERVER = 'http://127.0.0.1:2568';
// Accept the page under any local address, so two players can be tested as localhost and 127.0.0.1.
const proxy = { target: SERVER, headers: { origin: 'http://localhost:5173' } };

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), tailwindcss(), assetManifest(fileURLToPath(new URL('./public/assets', import.meta.url)))],
  // The public demo and the private game never overwrite each other's build.
  build: { outDir: mode === 'private' ? 'dist-private' : 'dist' },
  server: {
    port: 5173,
    host: true,
    proxy: mode === 'private' ? { '/api': proxy, '/plaza': { ...proxy, ws: true } } : undefined,
  },
}));
