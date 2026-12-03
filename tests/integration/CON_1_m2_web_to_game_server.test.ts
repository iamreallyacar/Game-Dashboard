import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryStorage } from '../../apps/web/src/test-support/memory-storage.js';
import {
  deleteSave,
  listHighScores,
  listSlots,
  openSave,
  sendMove,
  startGame,
} from '../../apps/web/src/api/game-server-api.js';
import type { Cell } from '@local/number-game';
import { findValidPair } from '../../packages/number-game/src/find-pair.js';
import { startHttpServer } from '../helpers/server.js';

const realFetch = globalThis.fetch.bind(globalThis);

beforeEach(() => {
  vi.stubGlobal('window', { localStorage: new MemoryStorage() });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('CON-1 Web App to Game Server M2', () => {
  it('CON_1_web_lists_starts_opens_moves_and_deletes_a_save_through_the_real_server', async () => {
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

      const emptySlots = await listSlots('number-game');
      expect(emptySlots).toEqual([
        { slotNumber: 1, save: null },
        { slotNumber: 2, save: null },
        { slotNumber: 3, save: null },
      ]);

      const started = await startGame({
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        options: { difficulty: 'normal' },
      });
      expect(started).toMatchObject({ slotNumber: 1, playerId: 'Sam', moveCount: 0 });
      const slots = await listSlots('number-game');
      expect(slots[0]?.save).toMatchObject({
        saveId: started.saveId,
        playerId: 'Sam',
        summary: { score: 0, category: 'normal' },
      });

      const opened = await openSave({
        gameId: 'number-game',
        slotNumber: 1,
        saveId: started.saveId,
      });
      expect(opened.state).toEqual(started.state);

      const state = opened.state as { readonly cells: readonly Cell[] };
      const pair = findValidPair(state.cells, 10);
      if (pair === null) {
        throw new Error('The started Number Game must have a pair');
      }
      await expect(
        sendMove(
          { gameId: 'number-game', slotNumber: 1, saveId: started.saveId },
          { type: 'match', firstIndex: pair.firstIndex, secondIndex: pair.secondIndex },
          0,
        ),
      ).resolves.toEqual({ gameOver: false });
      await expect(listHighScores('number-game', null)).resolves.toEqual([]);

      await expect(
        deleteSave({ gameId: 'number-game', slotNumber: 1, saveId: started.saveId }),
      ).resolves.toBeUndefined();
      expect((await listSlots('number-game'))[0]?.save).toBeNull();
    } finally {
      await server.close();
    }
  });
});
