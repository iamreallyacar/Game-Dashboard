import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryStorage } from '../../apps/web/src/test-support/memory-storage.js';
import { sendMove, startGame } from '../../apps/web/src/api/game-server-api.js';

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

describe('CON-4 Web App to API Contract M2', () => {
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
