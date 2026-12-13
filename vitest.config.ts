import { svelte } from '@sveltejs/vite-plugin-svelte';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const WEB_SVELTE_CONFIG = fileURLToPath(new URL('./apps/web/svelte.config.js', import.meta.url));

const JSDOM_TESTS = [
  'tests/components/**/*.test.ts',
  'tests/unit/web-app/router.test.ts',
  'tests/unit/web-app/game-server-api-m2.test.ts',
  'tests/unit/web-app/reduced-motion-preference.test.ts',
  'tests/unit/web-app/start-browser-app.test.ts',
];

export default defineConfig({
  plugins: [svelte({ configFile: WEB_SVELTE_CONFIG })],
  resolve: { conditions: ['browser'] },
  test: {
    testTimeout: 20_000,
    projects: [
      {
        extends: true,
        test: {
          name: 'jsdom',
          environment: 'jsdom',
          include: JSDOM_TESTS,
        },
      },
      {
        extends: true,
        test: {
          name: 'node',
          environment: 'node',
          include: ['packages/*/src/**/*.test.ts', 'apps/*/src/**/*.test.ts', 'tests/**/*.test.ts'],
          exclude: JSDOM_TESTS,
        },
      },
    ],
  },
});
