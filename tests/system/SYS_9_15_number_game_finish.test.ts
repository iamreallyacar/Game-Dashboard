import type { GameState } from '@local/number-game';
import { findValidPair } from '../../packages/number-game/src/find-pair.js';
import { cellsFromRows } from '../../packages/number-game/src/test-support.js';
import { describe, expect, it } from 'vitest';
import { startInMemoryServer, type InMemoryServer } from '../helpers/server.js';
import { DEVICE_A, NUMBER_SAVE_ID, insertSave, numberGameState } from '../helpers/m2.js';

async function createPlayer(server: InMemoryServer, playerId = 'Sam'): Promise<void> {
  const response = await server.app.inject({
    method: 'POST',
    url: '/api/players',
    body: { playerId },
  });
  expect(response.statusCode).toBe(201);
}

async function seedSave(
  server: InMemoryServer,
  rows: readonly string[],
  overrides: Partial<GameState> = {},
): Promise<string> {
  await createPlayer(server);
  insertSave(server.database, {
    gameId: 'number-game',
    slotNumber: 1,
    playerId: 'Sam',
    state: numberGameState({ cells: cellsFromRows(rows), ...overrides }),
    saveId: NUMBER_SAVE_ID,
  });
  return NUMBER_SAVE_ID;
}

async function postMove(server: InMemoryServer, saveId: string, move: unknown) {
  return server.app.inject({
    method: 'POST',
    url: `/api/games/number-game/slots/1/saves/${saveId}/moves`,
    headers: DEVICE_A,
    body: { move, moveNumber: 0 },
  });
}

async function openState(server: InMemoryServer, saveId: string) {
  const opened = await server.app.inject({
    method: 'POST',
    url: `/api/games/number-game/slots/1/saves/${saveId}/open`,
    headers: DEVICE_A,
  });
  expect(opened.statusCode).toBe(200);
  return opened.json<{ readonly state: GameState; readonly moveCount: number }>();
}

describe('SYS-15 Clear Number Game stages and finish a game', () => {
  for (const stage of [1, 4, 7, 12]) {
    it(`SYS_15_clears_stage_${String(stage)}_awards_its_bonus_and_starts_the_next_stage`, async () => {
      const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
      try {
        const saveId = await seedSave(server, ['11........'], { stage, score: 0 });
        const moved = await postMove(server, saveId, {
          type: 'match',
          firstIndex: 0,
          secondIndex: 1,
        });
        expect(moved.statusCode).toBe(200);
        expect(moved.json()).toEqual({ gameOver: false });
        const opened = await openState(server, saveId);
        expect(opened.state.stage).toBe(stage + 1);
        expect(opened.state.score).toBe(60 + 500 * stage);
        expect(opened.state.cells).toHaveLength(100);
        expect(opened.state.addNumbersLeft).toBe(5);
        expect(opened.state.hintsLeft).toBe(3);
        expect(findValidPair(opened.state.cells, 10)).not.toBeNull();
      } finally {
        await server.close();
      }
    });
  }

  it('SYS_9_SYS_15_ends_a_stuck_game_records_one_result_frees_the_slot_and_shows_it_in_the_leaderboard_and_personal_bests', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      const saveId = await seedSave(server, ['11........', '23........'], {
        score: 120,
        stage: 3,
        addNumbersLeft: 0,
      });
      const moved = await postMove(server, saveId, {
        type: 'match',
        firstIndex: 0,
        secondIndex: 1,
      });
      expect(moved.statusCode).toBe(200);
      const body = moved.json<{
        readonly gameOver: boolean;
        readonly result: {
          readonly playerId: string;
          readonly score: number;
          readonly category: string;
          readonly details: { readonly stage: number; readonly difficulty: string };
          readonly finishedAt: string;
        };
      }>();
      expect(body.gameOver).toBe(true);
      expect(body.result).toMatchObject({
        playerId: 'Sam',
        score: 180,
        category: 'normal',
        details: { stage: 3, difficulty: 'normal' },
      });
      expect(typeof body.result.finishedAt).toBe('string');

      const slots = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/slots',
      });
      expect(slots.json<{ slots: { save: unknown }[] }>().slots[0]?.save).toBeNull();

      const highs = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/high-scores',
      });
      expect(highs.json()).toMatchObject({
        highScores: [
          {
            playerId: 'Sam',
            score: 180,
            category: 'normal',
            details: { stage: 3, difficulty: 'normal' },
          },
        ],
      });

      const bests = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/personal-bests/Sam',
      });
      expect(bests.json()).toMatchObject({
        personalBests: [{ playerId: 'Sam', score: 180, category: 'normal' }],
      });
    } finally {
      await server.close();
    }
  });

  it('SYS_15_keeps_an_unfinished_game_in_its_slot_for_a_later_continue', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      await createPlayer(server);
      const started = await server.app.inject({
        method: 'POST',
        url: '/api/games/number-game/slots/1',
        headers: DEVICE_A,
        body: { playerId: 'Sam', options: { difficulty: 'normal' } },
      });
      expect(started.statusCode).toBe(201);
      const startedBody = started.json<{ readonly saveId: string; readonly state: GameState }>();
      const pair = findValidPair(startedBody.state.cells, 10);
      if (pair === null) {
        throw new Error('A started game must have a visible pair');
      }
      const moved = await postMove(server, startedBody.saveId, {
        type: 'match',
        firstIndex: pair.firstIndex,
        secondIndex: pair.secondIndex,
      });
      expect(moved.statusCode).toBe(200);
      const opened = await openState(server, startedBody.saveId);
      expect(opened.moveCount).toBe(1);
      expect(opened.state.score).toBe(10);
      const slots = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/slots',
      });
      expect(
        slots.json<{ slots: { save: { saveId: string } | null }[] }>().slots[0]?.save?.saveId,
      ).toBe(startedBody.saveId);
    } finally {
      await server.close();
    }
  });
});
