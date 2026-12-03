import { svelte } from '@sveltejs/vite-plugin-svelte';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const WEB_SVELTE_CONFIG = fileURLToPath(new URL('./apps/web/svelte.config.js', import.meta.url));

export default defineConfig({
  // Compiles the runes in .svelte.ts files, such as the timed state of the play screens.
  plugins: [svelte({ configFile: WEB_SVELTE_CONFIG })],
  // Component tests mount the browser build of Svelte, not its server renderer.
  resolve: { conditions: ['browser'] },
  test: {
    include: ['packages/*/src/**/*.test.ts', 'apps/*/src/**/*.test.ts', 'tests/**/*.test.ts'],
    testTimeout: 20_000,
  },
});
