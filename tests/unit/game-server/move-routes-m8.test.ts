import { describe, expect, it } from 'vitest';
import { startInMemoryServer } from '../../helpers/server.js';
import { DEVICE_A, NUMBER_SAVE_ID, insertSave, numberGameState } from '../../helpers/m2.js';
import { cellsFromRows } from '../../../packages/number-game/src/test-support.js';

const RESHUFFLE = { type: 'reshuffle' } as const;

async function startServerWithSave(): Promise<{
  readonly app: Awaited<ReturnType<typeof startInMemoryServer>>['app'];
  readonly database: Awaited<ReturnType<typeof startInMemoryServer>>['database'];
  readonly movesUrl: string;
  readonly openUrl: string;
  close(): Promise<void>;
}> {
  const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
  await server.app.inject({ method: 'POST', url: '/api/players', body: { playerId: 'Sam' } });
  const saveId = insertSave(server.database, {
    gameId: 'number-game',
    slotNumber: 1,
    playerId: 'Sam',
    state: numberGameState({
      cells: cellsFromRows(['3737......']),
      score: 40,
      stage: 2,
    }),
    saveId: NUMBER_SAVE_ID,
    stateVersion: 2,
  });
  return {
    ...server,
    movesUrl: `/api/games/number-game/slots/1/saves/${saveId}/moves`,
    openUrl: `/api/games/number-game/slots/1/saves/${saveId}/open`,
  };
}

interface OpenedSave {
  readonly state: {
    readonly cells: readonly (number | null)[];
    readonly score: number;
    readonly stage: number;
    readonly reshuffleLeft?: number;
  };
  readonly moveCount: number;
}

function sortedDigits(cells: readonly (number | null)[]): readonly number[] {
  return cells.filter((cell): cell is number => cell !== null).sort();
}

async function openSave(
  server: Awaited<ReturnType<typeof startServerWithSave>>,
): Promise<OpenedSave> {
  const opened = await server.app.inject({
    method: 'POST',
    url: server.openUrl,
    headers: DEVICE_A,
  });
  expect(opened.statusCode).toBe(200);
  return opened.json<OpenedSave>();
}

describe('routes/move-routes Reshuffle', () => {
  it('routes_move-routes_applies_a_reshuffle_once_saves_the_spent_use_and_answers_a_repeat', async () => {
    const server = await startServerWithSave();
    try {
      const first = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
        body: { move: RESHUFFLE, moveNumber: 0 },
      });
      expect(first.statusCode).toBe(200);
      expect(first.json()).toEqual({ gameOver: false });

      const opened = await openSave(server);
      expect(opened.moveCount).toBe(1);
      expect(opened.state.reshuffleLeft).toBe(0);
      expect(opened.state.score).toBe(40);
      expect(opened.state.stage).toBe(2);
      expect(sortedDigits(opened.state.cells)).toEqual([3, 3, 7, 7]);

      const repeated = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
        body: { move: RESHUFFLE, moveNumber: 0 },
      });
      expect(repeated.statusCode).toBe(200);
      expect(repeated.json()).toEqual({ gameOver: false });
      const reopened = await openSave(server);
      expect(reopened.moveCount).toBe(1);
      expect(reopened.state.cells).toEqual(opened.state.cells);
    } finally {
      await server.close();
    }
  });

  it('routes_move-routes_refuses_a_later_reshuffle_with_no_uses_left_without_changing_the_save', async () => {
    const server = await startServerWithSave();
    try {
      const first = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
        body: { move: RESHUFFLE, moveNumber: 0 },
      });
      expect(first.statusCode).toBe(200);
      const arranged = await openSave(server);

      const refused = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
        body: { move: RESHUFFLE, moveNumber: 1 },
      });
      expect(refused.statusCode).toBe(422);
      expect(refused.json()).toEqual({
        error: 'move-refused',
        message: 'Move refused: no-uses-left',
        reason: 'no-uses-left',
      });

      const unchanged = await openSave(server);
      expect(unchanged.moveCount).toBe(1);
      expect(unchanged.state.cells).toEqual(arranged.state.cells);
      expect(unchanged.state.reshuffleLeft).toBe(0);
      expect(unchanged.state.score).toBe(arranged.state.score);
    } finally {
      await server.close();
    }
  });
});
