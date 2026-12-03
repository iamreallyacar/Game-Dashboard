import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../apps/web/src/api/api-request.js';
import { createPlayer, listPlayerIds } from '../../../apps/web/src/api/game-server-api.js';

function answerWith(status: number, body: unknown) {
  const fetchSpy = vi.fn<(path: string, init: RequestInit) => Promise<Response>>(() =>
    Promise.resolve(Response.json(body, { status })),
  );
  vi.stubGlobal('fetch', fetchSpy);
  return fetchSpy;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('api/game-server-api', () => {
  it('api_game-server-api_lists_and_creates_player_ids', async () => {
    const fetchSpy = answerWith(200, { playerIds: ['Ana', 'Sam'] });
    await expect(listPlayerIds()).resolves.toEqual(['Ana', 'Sam']);
    expect(fetchSpy).toHaveBeenCalledWith('/api/players', {
      method: 'GET',
      headers: {},
    });

    fetchSpy.mockResolvedValueOnce(Response.json({ playerId: 'Sam' }, { status: 201 }));
    await expect(createPlayer('Sam')).resolves.toBe('Sam');
  });

  it('api_game-server-api_rejects_invalid_player_ids_locally_before_fetch', async () => {
    const fetchSpy = answerWith(201, { playerId: 'Sam' });
    for (const playerId of ['', ' Sam', 'Sam ', 'Sam  Lee', 'a'.repeat(25), 'Sam<script>']) {
      await expect(createPlayer(playerId)).rejects.toThrow();
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('api_game-server-api_propagates_player_exists_as_an_api_error', async () => {
    answerWith(409, { error: 'player-exists', message: 'The player ID is taken' });
    await expect(createPlayer('sam')).rejects.toEqual(
      new ApiError(409, 'player-exists', 'The player ID is taken', null),
    );
  });
});
