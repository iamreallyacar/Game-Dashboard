import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryStorage } from '../../apps/web/src/test-support/memory-storage.js';
import {
  deleteSave,
  listSlots,
  openSave,
  sendMove,
  startGame,
} from '../../apps/web/src/api/game-server-api.js';
import { parseGameState } from '@local/block-game';
import { startHttpServer } from '../helpers/server.js';

const realFetch = globalThis.fetch.bind(globalThis);

beforeEach(() => {
  vi.stubGlobal('window', { localStorage: new MemoryStorage() });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('CON-1 Web App to Game Server M4', () => {
  it('CON_1_web_starts_opens_moves_and_summarizes_a_block_game_through_the_real_server', async () => {
    const server = await startHttpServer({ saveSlotsPerGame: 3 });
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

      const started = await startGame({
        gameId: 'block-game',
        slotNumber: 1,
        playerId: 'Sam',
        options: {},
      });
      expect(started).toMatchObject({ slotNumber: 1, playerId: 'Sam', moveCount: 0 });
      const initialState = parseGameState(started.state);
      expect(initialState.cells).toHaveLength(100);
      expect(initialState.slots.filter((shapeId) => shapeId !== null)).toHaveLength(3);

      const opened = await openSave({
        gameId: 'block-game',
        slotNumber: 1,
        saveId: started.saveId,
      });
      expect(parseGameState(opened.state)).toEqual(initialState);

      await expect(
        sendMove(
          { gameId: 'block-game', slotNumber: 1, saveId: started.saveId },
          { type: 'place-shape', slotIndex: 0, topRow: 0, leftColumn: 0 },
          0,
        ),
      ).resolves.toEqual({ gameOver: false });

      const afterMove = await openSave({
        gameId: 'block-game',
        slotNumber: 1,
        saveId: started.saveId,
      });
      const movedState = parseGameState(afterMove.state);
      expect(movedState.shapesPlaced).toBe(1);
      expect(movedState.slots[0]).toBeNull();
      expect(movedState.score).toBeGreaterThan(0);
      expect((await listSlots('block-game'))[0]?.save).toMatchObject({
        saveId: started.saveId,
        summary: { score: movedState.score, category: 'standard' },
      });

      await expect(
        deleteSave({ gameId: 'block-game', slotNumber: 1, saveId: started.saveId }),
      ).resolves.toBeUndefined();
      expect((await listSlots('block-game'))[0]?.save).toBeNull();
    } finally {
      await server.close();
    }
  });
});
