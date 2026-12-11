import type { GameState } from '@local/number-game';
import { describe, expect, it } from 'vitest';
import { findValidPair } from '../../packages/number-game/src/find-pair.js';
import { cellsFromRows } from '../../packages/number-game/src/test-support.js';
import { startInMemoryServer, type InMemoryServer } from '../helpers/server.js';
import { DEVICE_A, DEVICE_B, NUMBER_SAVE_ID, insertSave, numberGameState } from '../helpers/m2.js';

interface OpenedSave {
  readonly state: GameState;
  readonly moveCount: number;
}

async function createPlayer(server: InMemoryServer): Promise<void> {
  const created = await server.app.inject({
    method: 'POST',
    url: '/api/players',
    body: { playerId: 'Sam' },
  });
  expect(created.statusCode).toBe(201);
}

function moveUrl(saveId: string): string {
  return `/api/games/number-game/slots/1/saves/${saveId}/moves`;
}

function openUrl(saveId: string): string {
  return `/api/games/number-game/slots/1/saves/${saveId}/open`;
}

async function postReshuffle(
  server: InMemoryServer,
  saveId: string,
  moveNumber: number,
  device: Readonly<Record<string, string>> = DEVICE_A,
) {
  return server.app.inject({
    method: 'POST',
    url: moveUrl(saveId),
    headers: device,
    body: { move: { type: 'reshuffle' }, moveNumber },
  });
}

async function openSave(
  server: InMemoryServer,
  saveId: string,
  device: Readonly<Record<string, string>> = DEVICE_A,
): Promise<OpenedSave> {
  const opened = await server.app.inject({
    method: 'POST',
    url: openUrl(saveId),
    headers: device,
  });
  expect(opened.statusCode).toBe(200);
  return opened.json<OpenedSave>();
}

function sortedDigits(cells: readonly (number | null)[]): readonly number[] {
  return cells.filter((cell): cell is number => cell !== null).sort();
}

describe('SYS-41 Rearrange the board with Reshuffle', () => {
  it('SYS_41_SYS_5_SYS_29_starts_with_one_use_and_applies_a_reshuffle_move_that_saves_at_once', async () => {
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
      expect(startedBody.state.reshuffleLeft).toBe(1);

      const moved = await postReshuffle(server, startedBody.saveId, 0);
      expect(moved.statusCode).toBe(200);
      expect(moved.json()).toEqual({ gameOver: false });

      const opened = await openSave(server, startedBody.saveId);
      expect(opened.moveCount).toBe(1);
      expect(opened.state.reshuffleLeft).toBe(0);
      expect(opened.state.score).toBe(startedBody.state.score);
      expect(opened.state.stage).toBe(startedBody.state.stage);
      expect(sortedDigits(opened.state.cells)).toEqual(sortedDigits(startedBody.state.cells));
    } finally {
      await server.close();
    }
  });

  it('SYS_41_SYS_15_SYS_29_rearranges_a_stuck_board_then_refuses_a_spent_reshuffle_with_no_uses_left', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      await createPlayer(server);
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state: numberGameState({
          cells: cellsFromRows(['1212121212', '3434343434']),
          addNumbersLeft: 0,
        }),
        saveId: NUMBER_SAVE_ID,
        stateVersion: 2,
      });

      const first = await postReshuffle(server, NUMBER_SAVE_ID, 0);
      expect(first.statusCode).toBe(200);
      expect(first.json()).toEqual({ gameOver: false });
      const arranged = await openSave(server, NUMBER_SAVE_ID);
      expect(arranged.state.reshuffleLeft).toBe(0);
      expect(findValidPair(arranged.state.cells, 10)).not.toBeNull();

      const refused = await postReshuffle(server, NUMBER_SAVE_ID, 1);
      expect(refused.statusCode).toBe(422);
      expect(refused.json()).toEqual({
        error: 'move-refused',
        message: 'Move refused: no-uses-left',
        reason: 'no-uses-left',
      });
      const unchanged = await openSave(server, NUMBER_SAVE_ID);
      expect(unchanged.moveCount).toBe(1);
      expect(unchanged.state.cells).toEqual(arranged.state.cells);
      expect(unchanged.state.score).toBe(arranged.state.score);
      expect(unchanged.state.reshuffleLeft).toBe(0);
    } finally {
      await server.close();
    }
  });

  it('SYS_4_SYS_8_opens_a_save_written_before_reshuffle_existed_with_one_use_and_keeps_its_facts', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      await createPlayer(server);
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

      const opened = await openSave(server, NUMBER_SAVE_ID);
      expect(opened.state).toMatchObject({
        cells: cellsFromRows(['55........']),
        score: 30,
        stage: 3,
        difficulty: 'normal',
        addNumbersLeft: 2,
        hintsLeft: 1,
        reshuffleLeft: 1,
      });
    } finally {
      await server.close();
    }
  });

  it('SYS_4_keeps_a_spent_reshuffle_spent_after_reopening_on_another_device', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      await createPlayer(server);
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state: numberGameState({
          cells: cellsFromRows(['3737......']),
          score: 1200,
          stage: 3,
          addNumbersLeft: 1,
          hintsLeft: 2,
        }),
        saveId: NUMBER_SAVE_ID,
        stateVersion: 2,
      });

      const spent = await postReshuffle(server, NUMBER_SAVE_ID, 0);
      expect(spent.statusCode).toBe(200);
      const opened = await openSave(server, NUMBER_SAVE_ID, DEVICE_B);
      expect(opened.state).toMatchObject({
        score: 1200,
        stage: 3,
        addNumbersLeft: 1,
        hintsLeft: 2,
        reshuffleLeft: 0,
      });
    } finally {
      await server.close();
    }
  });
});
