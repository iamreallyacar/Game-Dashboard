import { afterEach, describe, expect, it, vi } from 'vitest';
import { listPlayerIds } from '../../apps/web/src/api/game-server-api.js';
import { makeWebAppDir, startHttpServer } from '../helpers/server.js';

const realFetch = globalThis.fetch.bind(globalThis);

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('CON-1 Web App to Game Server', () => {
  it('CON_1_web_reaches_the_real_server_over_http_for_players_and_pages', async () => {
    const server = await startHttpServer({ webAppDir: makeWebAppDir() });
    vi.stubGlobal('fetch', (path: string, init?: RequestInit) =>
      realFetch(new URL(path, server.baseUrl), init),
    );
    try {
      const created = await realFetch(`${server.baseUrl}/api/players`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ playerId: 'Sam' }),
      });
      expect(created.status).toBe(201);

      await expect(listPlayerIds()).resolves.toEqual(['Sam']);

      const page = await realFetch(server.baseUrl);
      expect(page.status).toBe(200);
      expect(await page.text()).toContain('Game Dashboard');
    } finally {
      await server.close();
    }
  });
});
