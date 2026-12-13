import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../apps/web/src/api/api-request.js';
import {
  createPlayer,
  deleteSave,
  listHighScores,
  listPersonalBests,
  listPlayerIds,
  listSlots,
  openSave,
  sendMove,
  startGame,
} from '../../../apps/web/src/api/game-server-api.js';
import { MemoryStorage } from '../../../apps/web/src/test-support/memory-storage.js';

const SAVE_ID = '123e4567-e89b-12d3-a456-426614174000';
const PLAYED_AT = '2026-12-03T12:00:00.000Z';
const OPENED_SAVE = {
  saveId: SAVE_ID,
  slotNumber: 2,
  playerId: 'Sam',
  lastPlayedAt: PLAYED_AT,
  moveCount: 0,
  state: { cells: [1, 1], score: 0 },
};
const RESULT = {
  playerId: 'Sam',
  score: 840,
  category: 'normal',
  details: { stage: 6, difficulty: 'normal' },
  finishedAt: PLAYED_AT,
};

function answerWith(status: number, body: unknown) {
  const fetchSpy = vi.fn<(path: string, init: RequestInit) => Promise<Response>>(() =>
    Promise.resolve(Response.json(body, { status })),
  );
  vi.stubGlobal('fetch', fetchSpy);
  return fetchSpy;
}

function lastCall(fetchSpy: ReturnType<typeof answerWith>): [string, RequestInit] {
  const call = fetchSpy.mock.calls.at(-1);
  if (call === undefined) {
    throw new Error('fetch was not called');
  }
  return call;
}

beforeEach(() => {
  if (typeof window === 'undefined') {
    vi.stubGlobal('window', { localStorage: new MemoryStorage() });
  }
});

afterEach(() => {
  if (typeof window !== 'undefined') {
    window.localStorage.clear();
  }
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

  it('api_game-server-api_lists_slots_and_starts_opens_deletes_and_moves_a_save', async () => {
    const fetchSpy = answerWith(200, { slots: [{ slotNumber: 2, save: null }] });
    await expect(listSlots('number-game')).resolves.toEqual([{ slotNumber: 2, save: null }]);
    expect(lastCall(fetchSpy)).toEqual([
      '/api/games/number-game/slots',
      { method: 'GET', headers: {} },
    ]);

    fetchSpy.mockResolvedValueOnce(Response.json(OPENED_SAVE, { status: 201 }));
    await expect(
      startGame({
        gameId: 'number-game',
        slotNumber: 2,
        playerId: 'Sam',
        options: { difficulty: 'easy' },
      }),
    ).resolves.toEqual(OPENED_SAVE);
    const [startPath, startInit] = lastCall(fetchSpy);
    expect(startPath).toBe('/api/games/number-game/slots/2');
    expect(startInit.method).toBe('POST');
    expect(JSON.parse(startInit.body as string)).toEqual({
      playerId: 'Sam',
      options: { difficulty: 'easy' },
    });
    expect((startInit.headers as Record<string, string>)['x-device-id']).toMatch(/^[0-9a-f]{32}$/);

    fetchSpy.mockResolvedValueOnce(Response.json(OPENED_SAVE));
    await expect(
      openSave({ gameId: 'number-game', slotNumber: 2, saveId: SAVE_ID }),
    ).resolves.toEqual(OPENED_SAVE);
    expect(lastCall(fetchSpy)[0]).toBe(`/api/games/number-game/slots/2/saves/${SAVE_ID}/open`);

    fetchSpy.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await expect(
      deleteSave({ gameId: 'number-game', slotNumber: 2, saveId: SAVE_ID }),
    ).resolves.toBeUndefined();
    expect(lastCall(fetchSpy)).toEqual([
      `/api/games/number-game/slots/2/saves/${SAVE_ID}`,
      { method: 'DELETE', headers: {} },
    ]);

    fetchSpy.mockResolvedValueOnce(Response.json({ gameOver: false }));
    await expect(
      sendMove({ gameId: 'number-game', slotNumber: 2, saveId: SAVE_ID }, { type: 'hint' }, 3),
    ).resolves.toEqual({ gameOver: false });
    const [movePath, moveInit] = lastCall(fetchSpy);
    expect(movePath).toBe(`/api/games/number-game/slots/2/saves/${SAVE_ID}/moves`);
    expect(JSON.parse(moveInit.body as string)).toEqual({
      move: { type: 'hint' },
      moveNumber: 3,
    });
  });

  it('api_game-server-api_requests_high_scores_with_and_without_a_category', async () => {
    const fetchSpy = answerWith(200, { highScores: [RESULT] });
    await expect(listHighScores('number-game', null)).resolves.toEqual([RESULT]);
    expect(lastCall(fetchSpy)[0]).toBe('/api/games/number-game/high-scores');
    await expect(listHighScores('number-game', 'hard')).resolves.toEqual([RESULT]);
    expect(lastCall(fetchSpy)[0]).toBe('/api/games/number-game/high-scores?category=hard');
  });

  it('api_game-server-api_requests_personal_bests_for_an_encoded_player_id', async () => {
    const fetchSpy = answerWith(200, { personalBests: [RESULT] });
    await expect(listPersonalBests('block-game', 'Élodie')).resolves.toEqual([RESULT]);
    expect(lastCall(fetchSpy)[0]).toBe('/api/games/block-game/personal-bests/%C3%89lodie');
  });
});
