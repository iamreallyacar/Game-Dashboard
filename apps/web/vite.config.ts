import { fileURLToPath } from 'node:url';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig, loadEnv } from 'vite';

const REPO_ROOT = fileURLToPath(new URL('../../', import.meta.url));
const DEFAULT_SERVER_PORT = '3000';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, REPO_ROOT, '');
  const serverPort = env['PORT'] ?? DEFAULT_SERVER_PORT;
  return {
    plugins: [svelte()],
    build: { assetsInlineLimit: 0 },
    server: { proxy: { '/api': { target: `http://localhost:${serverPort}`, ws: true } } },
  };
});
