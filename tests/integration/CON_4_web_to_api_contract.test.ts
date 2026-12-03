import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPlayer } from '../../apps/web/src/api/game-server-api.js';
import { startHttpServer } from '../helpers/server.js';

const realFetch = globalThis.fetch.bind(globalThis);

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('CON-4 Web App to API Contract', () => {
  it('CON_4_web_refuses_an_invalid_player_id_before_it_reaches_the_server', async () => {
    const server = await startHttpServer();
    let requests = 0;
    vi.stubGlobal('fetch', (path: string, init?: RequestInit) => {
      requests += 1;
      return realFetch(new URL(path, server.baseUrl), init);
    });
    try {
      await expect(createPlayer(' Sam')).rejects.toThrow();
      expect(requests).toBe(0);
      const list = await realFetch(`${server.baseUrl}/api/players`);
      expect(await list.json()).toEqual({ playerIds: [] });
    } finally {
      await server.close();
    }
  });
});
