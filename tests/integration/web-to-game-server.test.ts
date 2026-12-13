import { parseGameState } from '@local/block-game';
import type { Cell } from '@local/number-game';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HighScoresStore } from '../../apps/server/src/database/high-scores-store.js';
import {
  deleteSave,
  listHighScores,
  listPersonalBests,
  listPlayerIds,
  listSlots,
  openSave,
  sendMove,
  startGame,
} from '../../apps/web/src/api/game-server-api.js';
import { MemoryStorage } from '../../apps/web/src/test-support/memory-storage.js';
import { findValidPair } from '../../packages/number-game/src/find-pair.js';
import { colourGameResult, insertResult, numberGameResult } from '../helpers/game-fixtures.js';
import { makeWebAppDir, startHttpServer } from '../helpers/server.js';

const realFetch = globalThis.fetch.bind(globalThis);

beforeEach(() => {
  vi.stubGlobal('window', { localStorage: new MemoryStorage() });
});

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

  it('CON_1_web_reads_a_bounded_leaderboard_and_the_full_readable_personal_bests_through_the_real_server', async () => {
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

      for (let score = 0; score < 25; score += 1) {
        insertResult(server.database, {
          ...numberGameResult(
            'Sam',
            score,
            `2026-01-01T00:00:${String(score).padStart(2, '0')}.000Z`,
          ),
        });
      }
      new HighScoresStore(server.database).insertResult({
        gameId: 'number-game',
        playerIds: ['Sam'],
        score: 999,
        category: 'normal',
        detailsJson: JSON.stringify({ stage: 'six', difficulty: 'normal' }),
        detailsVersion: 2,
        finishedAt: '2026-01-04T00:00:00.000Z',
      });

      const leaderboard = await listHighScores('number-game', null);
      expect(leaderboard).toHaveLength(20);
      expect(leaderboard[0]).toMatchObject({ playerId: 'Sam', score: 24 });
      expect(leaderboard.at(-1)).toMatchObject({ score: 5 });

      insertResult(server.database, {
        ...numberGameResult('Sam', 10, '2026-01-02T00:00:00.000Z'),
        category: 'easy',
        details: { stage: 2, difficulty: 'easy' },
      });
      insertResult(server.database, {
        ...numberGameResult('Sam', 30, '2026-01-03T00:00:00.000Z'),
        category: 'hard',
        details: { stage: 8, difficulty: 'hard' },
      });
      const personalBests = await listPersonalBests('number-game', 'Sam');
      expect(personalBests.map((result) => [result.category, result.score])).toEqual([
        ['easy', 10],
        ['normal', 24],
        ['hard', 30],
      ]);
    } finally {
      await server.close();
    }
  });

  it('CON_1_reads_colour_leaderboards_and_personal_bests_through_the_real_server', async () => {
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

      insertResult(
        server.database,
        colourGameResult('Sam', 1200, 'easy', 37, '2026-01-01T00:00:00.000Z'),
      );
      insertResult(
        server.database,
        colourGameResult('Sam', 2860, 'normal', 4, '2026-01-02T00:00:00.000Z'),
      );
      insertResult(
        server.database,
        colourGameResult('Sam', 5000, 'hard', 0, '2026-01-03T00:00:00.000Z'),
      );
      new HighScoresStore(server.database).insertResult({
        gameId: 'colour-game',
        playerIds: ['Sam'],
        score: 9000,
        category: 'hard',
        detailsJson: JSON.stringify({ tilesLeft: 0, extra: true }),
        detailsVersion: 1,
        finishedAt: '2026-01-04T00:00:00.000Z',
      });

      const leaderboard = await listHighScores('colour-game', null);
      expect(leaderboard.map((result) => [result.category, result.score])).toEqual([
        ['hard', 5000],
        ['normal', 2860],
        ['easy', 1200],
      ]);
      expect(leaderboard[0]?.details).toEqual({ tilesLeft: 0 });

      const hard = await listHighScores('colour-game', 'hard');
      expect(hard.map((result) => result.score)).toEqual([5000]);

      const bests = await listPersonalBests('colour-game', 'Sam');
      expect(bests.map((result) => [result.category, result.score])).toEqual([
        ['easy', 1200],
        ['normal', 2860],
        ['hard', 5000],
      ]);
    } finally {
      await server.close();
    }
  });
});
