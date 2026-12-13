import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPlayer, sendMove, startGame } from '../../apps/web/src/api/game-server-api.js';
import { MemoryStorage } from '../../apps/web/src/test-support/memory-storage.js';
import { startHttpServer } from '../helpers/server.js';

const realFetch = globalThis.fetch.bind(globalThis);

beforeEach(() => {
  vi.stubGlobal('window', { localStorage: new MemoryStorage() });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubFetch(): ReturnType<typeof vi.fn> {
  const fetchSpy = vi.fn(() => Promise.resolve(Response.json({}, { status: 500 })));
  vi.stubGlobal('fetch', fetchSpy);
  return fetchSpy;
}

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

  it('CON_4_web_refuses_invalid_start_and_move_bodies_before_fetch', async () => {
    const fetchSpy = stubFetch();
    await expect(
      startGame({
        gameId: 'number-game',
        slotNumber: 1,
        playerId: ' Sam',
        options: { difficulty: 'easy' },
      }),
    ).rejects.toThrow();
    await expect(
      sendMove(
        { gameId: 'number-game', slotNumber: 1, saveId: '123e4567-e89b-12d3-a456-426614174000' },
        { type: 'hint' },
        -1,
      ),
    ).rejects.toThrow();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
