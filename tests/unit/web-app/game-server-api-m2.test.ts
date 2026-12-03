// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  deleteSave,
  listHighScores,
  listPersonalBests,
  listSlots,
  openSave,
  sendMove,
  startGame,
} from '../../../apps/web/src/api/game-server-api.js';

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

function answerWith(body: unknown, status = 200): ReturnType<typeof vi.fn> {
  const fetchSpy = vi.fn(() => Promise.resolve(Response.json(body, { status })));
  vi.stubGlobal('fetch', fetchSpy);
  return fetchSpy;
}

function lastCall(fetchSpy: ReturnType<typeof vi.fn>): [string, RequestInit] {
  const call = fetchSpy.mock.calls.at(-1) as [string, RequestInit] | undefined;
  if (call === undefined) {
    throw new Error('fetch was not called');
  }
  return call;
}

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe('api/game-server-api M2', () => {
  it('api_game-server-api_lists_slots_and_starts_opens_deletes_and_moves_a_save', async () => {
    const fetchSpy = answerWith({ slots: [{ slotNumber: 2, save: null }] });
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
    const fetchSpy = answerWith({ highScores: [RESULT] });
    await expect(listHighScores('number-game', null)).resolves.toEqual([RESULT]);
    expect(lastCall(fetchSpy)[0]).toBe('/api/games/number-game/high-scores');
    await expect(listHighScores('number-game', 'hard')).resolves.toEqual([RESULT]);
    expect(lastCall(fetchSpy)[0]).toBe('/api/games/number-game/high-scores?category=hard');
  });

  it('api_game-server-api_requests_personal_bests_for_an_encoded_player_id', async () => {
    const fetchSpy = answerWith({ personalBests: [RESULT] });
    await expect(listPersonalBests('block-game', 'Élodie')).resolves.toEqual([RESULT]);
    expect(lastCall(fetchSpy)[0]).toBe('/api/games/block-game/personal-bests/%C3%89lodie');
  });
});
