import { describe, expect, it } from 'vitest';
import { startInMemoryServer } from '../../helpers/server.js';
import { DEVICE_A, NUMBER_SAVE_ID, insertSave, numberGameState } from '../../helpers/m2.js';
import { cellsFromRows } from '../../../packages/number-game/src/test-support.js';

async function startServerWithPlayers() {
  const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
  const created = await server.app.inject({
    method: 'POST',
    url: '/api/players',
    body: { playerId: 'Sam' },
  });
  expect(created.statusCode).toBe(201);
  return server;
}

function openUrl(saveId: string): string {
  return `/api/games/number-game/slots/1/saves/${saveId}/open`;
}

describe('routes/save-slot-routes Reshuffle', () => {
  it('routes_save-slot-routes_reopens_a_save_after_a_reshuffle_with_the_rearranged_board_and_no_uses_left', async () => {
    const server = await startServerWithPlayers();
    try {
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state: numberGameState({
          cells: cellsFromRows(['1234567891', '234567....']),
          score: 40,
          stage: 2,
        }),
        saveId: NUMBER_SAVE_ID,
        stateVersion: 2,
      });

      const moved = await server.app.inject({
        method: 'POST',
        url: `/api/games/number-game/slots/1/saves/${NUMBER_SAVE_ID}/moves`,
        headers: DEVICE_A,
        body: { move: { type: 'reshuffle' }, moveNumber: 0 },
      });
      expect(moved.statusCode).toBe(200);

      const opened = await server.app.inject({
        method: 'POST',
        url: openUrl(NUMBER_SAVE_ID),
        headers: DEVICE_A,
      });
      expect(opened.statusCode).toBe(200);
      const body = opened.json<{
        moveCount: number;
        state: {
          cells: readonly (number | null)[];
          score: number;
          stage: number;
          reshuffleLeft?: number;
        };
      }>();
      expect(body.moveCount).toBe(1);
      expect(body.state.reshuffleLeft).toBe(0);
      expect(body.state.score).toBe(40);
      expect(body.state.stage).toBe(2);
      const digits = body.state.cells.filter((cell): cell is number => cell !== null);
      expect(digits).toHaveLength(16);
      expect([...digits].sort()).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 9]);
      expect(body.state.cells.slice(0, 16).every((cell) => cell !== null)).toBe(true);
      expect(body.state.cells.slice(16).every((cell) => cell === null)).toBe(true);
    } finally {
      await server.close();
    }
  });

  it('routes_save-slot-routes_opens_a_save_written_before_reshuffle_existed_with_one_use', async () => {
    const server = await startServerWithPlayers();
    try {
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state: numberGameState({
          cells: cellsFromRows(['55........']),
          score: 30,
          stage: 3,
          addNumbersLeft: 2,
          hintsLeft: 1,
        }),
        saveId: NUMBER_SAVE_ID,
        stateVersion: 2,
      });

      const opened = await server.app.inject({
        method: 'POST',
        url: openUrl(NUMBER_SAVE_ID),
        headers: DEVICE_A,
      });
      expect(opened.statusCode).toBe(200);
      expect(opened.json()).toMatchObject({
        state: {
          cells: cellsFromRows(['55........']),
          score: 30,
          stage: 3,
          difficulty: 'normal',
          addNumbersLeft: 2,
          hintsLeft: 1,
          reshuffleLeft: 1,
        },
      });
    } finally {
      await server.close();
    }
  });
});
