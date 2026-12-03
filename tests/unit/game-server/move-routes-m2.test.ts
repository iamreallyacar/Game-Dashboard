import { describe, expect, it } from 'vitest';
import { SaveSlotsStore } from '../../../apps/server/src/database/save-slots-store.js';
import { startInMemoryServer } from '../../helpers/server.js';
import {
  BLOCK_SAVE_ID,
  DEVICE_A,
  DEVICE_B,
  NUMBER_SAVE_ID,
  blockGameState,
  insertSave,
  numberGameState,
} from '../../helpers/m2.js';
import { cellsFromRows } from '../../../packages/block-game/src/test-support.js';

const MATCH = { type: 'match', firstIndex: 0, secondIndex: 1 } as const;

async function startServerWithSave(
  state = numberGameState(),
  moveCount = 0,
): Promise<{
  readonly app: Awaited<ReturnType<typeof startInMemoryServer>>['app'];
  readonly database: Awaited<ReturnType<typeof startInMemoryServer>>['database'];
  readonly movesUrl: string;
  readonly openUrl: string;
  close(): Promise<void>;
}> {
  const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
  const created = await server.app.inject({
    method: 'POST',
    url: '/api/players',
    body: { playerId: 'Sam' },
  });
  expect(created.statusCode).toBe(201);
  const saveId = insertSave(server.database, {
    gameId: 'number-game',
    slotNumber: 1,
    playerId: 'Sam',
    state,
    saveId: NUMBER_SAVE_ID,
    moveCount,
  });
  return {
    ...server,
    movesUrl: `/api/games/number-game/slots/1/saves/${saveId}/moves`,
    openUrl: `/api/games/number-game/slots/1/saves/${saveId}/open`,
  };
}

describe('routes/move-routes M2', () => {
  it('routes_move-routes_applies_the_next_move_once_and_answers_a_repeat_without_applying_it', async () => {
    const server = await startServerWithSave();
    try {
      const first = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
        body: { move: MATCH, moveNumber: 0 },
      });
      expect(first.statusCode).toBe(200);
      expect(first.json()).toEqual({ gameOver: false });
      const opened = await server.app.inject({
        method: 'POST',
        url: server.openUrl,
        headers: DEVICE_A,
      });
      expect(opened.json()).toMatchObject({ moveCount: 1 });

      const repeated = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
        body: { move: MATCH, moveNumber: 0 },
      });
      expect(repeated.statusCode).toBe(200);
      expect(repeated.json()).toEqual({ gameOver: false });
      const reopened = await server.app.inject({
        method: 'POST',
        url: server.openUrl,
        headers: DEVICE_A,
      });
      expect(reopened.json()).toMatchObject({ moveCount: 1 });
    } finally {
      await server.close();
    }
  });

  it('routes_move-routes_refuses_out_of_order_moves_and_missing_or_malformed_bodies', async () => {
    const server = await startServerWithSave();
    try {
      const outOfOrder = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
        body: { move: MATCH, moveNumber: 1 },
      });
      expect(outOfOrder.statusCode).toBe(409);
      expect(outOfOrder.json()).toMatchObject({ error: 'move-out-of-order' });

      const missing = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
      });
      expect(missing.statusCode).toBe(400);
      expect(missing.json()).toMatchObject({ error: 'invalid-request' });

      const malformed = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: { ...DEVICE_A, 'content-type': 'application/json' },
        payload: '{"move":',
      });
      expect(malformed.statusCode).toBe(400);
      expect(malformed.json()).toMatchObject({ error: 'invalid-request' });
    } finally {
      await server.close();
    }
  });

  it('routes_move-routes_refuses_another_device_and_a_stale_save_before_the_lock', async () => {
    const server = await startServerWithSave();
    try {
      const otherDevice = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_B,
        body: { move: MATCH, moveNumber: 0 },
      });
      expect(otherDevice.statusCode).toBe(409);
      expect(otherDevice.json()).toMatchObject({ error: 'opened-elsewhere' });

      const stale = await server.app.inject({
        method: 'POST',
        url: '/api/games/number-game/slots/1/saves/123e4567-e89b-12d3-a456-426614174099/moves',
        headers: DEVICE_B,
        body: { move: MATCH, moveNumber: 0 },
      });
      expect(stale.statusCode).toBe(410);
      expect(stale.json()).toMatchObject({ error: 'save-gone' });
    } finally {
      await server.close();
    }
  });

  it('routes_move-routes_reports_invalid_moves_refusals_and_broken_saves', async () => {
    const server = await startServerWithSave();
    try {
      const invalidMove = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
        body: { move: { type: 'match' }, moveNumber: 0 },
      });
      expect(invalidMove.statusCode).toBe(400);
      expect(invalidMove.json()).toMatchObject({ error: 'invalid-move' });

      const refused = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
        body: { move: { type: 'match', firstIndex: 0, secondIndex: 2 }, moveNumber: 0 },
      });
      expect(refused.statusCode).toBe(422);
      expect(refused.json()).toEqual({
        error: 'move-refused',
        message: 'Move refused: empty-cell',
        reason: 'empty-cell',
      });

      server.database
        .prepare('UPDATE save_slots SET state_json = ? WHERE save_id = ?')
        .run('{"unknownField":true}', NUMBER_SAVE_ID);
      const broken = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
        body: { move: MATCH, moveNumber: 0 },
      });
      expect(broken.statusCode).toBe(500);
      expect(broken.json()).toMatchObject({ error: 'broken-save' });
    } finally {
      await server.close();
    }
  });

  it('routes_move-routes_records_one_result_names_one_player_and_frees_the_slot', async () => {
    const server = await startServerWithSave(
      numberGameState({
        cells: [
          1,
          1,
          null,
          null,
          null,
          null,
          null,
          null,
          null,
          null,
          2,
          3,
          null,
          null,
          null,
          null,
          null,
          null,
          null,
          null,
        ],
        addNumbersLeft: 0,
      }),
    );
    try {
      const moved = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
        body: { move: MATCH, moveNumber: 0 },
      });
      expect(moved.statusCode).toBe(200);
      expect(moved.json()).toMatchObject({
        gameOver: true,
        result: {
          playerId: 'Sam',
          category: 'normal',
          details: { stage: 1, difficulty: 'normal' },
        },
      });
      const listed = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/slots',
      });
      expect(listed.json<{ slots: { save: unknown }[] }>().slots[0]?.save).toBeNull();

      const resultRows = server.database.prepare('SELECT COUNT(*) AS count FROM high_scores').get();
      expect(resultRows).toEqual({ count: 1 });
      const playerRows = server.database.prepare('SELECT player_id FROM high_score_players').all();
      expect(playerRows).toEqual([{ player_id: 'Sam' }]);
    } finally {
      await server.close();
    }
  });
});

async function startServerWithBlockSave(state = blockGameState()): Promise<{
  readonly app: Awaited<ReturnType<typeof startInMemoryServer>>['app'];
  readonly database: Awaited<ReturnType<typeof startInMemoryServer>>['database'];
  readonly movesUrl: string;
  readonly openUrl: string;
  close(): Promise<void>;
}> {
  const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
  await server.app.inject({
    method: 'POST',
    url: '/api/players',
    body: { playerId: 'Sam' },
  });
  const saveId = insertSave(server.database, {
    gameId: 'block-game',
    slotNumber: 1,
    playerId: 'Sam',
    state,
    saveId: BLOCK_SAVE_ID,
  });
  return {
    ...server,
    movesUrl: `/api/games/block-game/slots/1/saves/${saveId}/moves`,
    openUrl: `/api/games/block-game/slots/1/saves/${saveId}/open`,
  };
}

const INVERTED_CHECKERBOARD_ROWS = Array.from({ length: 10 }, (_, row) =>
  row % 2 === 0 ? '.0.0.0.0.0' : '0.0.0.0.0.',
);

describe('routes/move-routes M2 Block Game', () => {
  it('routes_move-routes_applies_one_block_placement_and_refuses_a_repeat_and_out_of_order_number', async () => {
    const server = await startServerWithBlockSave();
    try {
      const placement = { type: 'place-shape', slotIndex: 0, topRow: 0, leftColumn: 0 } as const;
      const first = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
        body: { move: placement, moveNumber: 0 },
      });
      expect(first.statusCode).toBe(200);
      expect(first.json()).toEqual({ gameOver: false });
      const opened = await server.app.inject({
        method: 'POST',
        url: server.openUrl,
        headers: DEVICE_A,
      });
      expect(opened.json()).toMatchObject({
        moveCount: 1,
        state: { score: 1, slots: [null, 'square-2', 'line-3-horizontal'] },
      });

      const repeated = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
        body: { move: placement, moveNumber: 0 },
      });
      expect(repeated.json()).toEqual({ gameOver: false });
      const reopened = await server.app.inject({
        method: 'POST',
        url: server.openUrl,
        headers: DEVICE_A,
      });
      expect(reopened.json()).toMatchObject({ moveCount: 1 });

      const outOfOrder = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
        body: { move: placement, moveNumber: 2 },
      });
      expect(outOfOrder.statusCode).toBe(409);
      expect(outOfOrder.json()).toMatchObject({ error: 'move-out-of-order' });
    } finally {
      await server.close();
    }
  });

  it('routes_move-routes_refuses_a_block_move_from_another_device', async () => {
    const server = await startServerWithBlockSave();
    try {
      await server.app.inject({
        method: 'POST',
        url: server.openUrl,
        headers: DEVICE_B,
      });
      const refused = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
        body: {
          move: { type: 'place-shape', slotIndex: 0, topRow: 0, leftColumn: 0 },
          moveNumber: 0,
        },
      });
      expect(refused.statusCode).toBe(409);
      expect(refused.json()).toMatchObject({ error: 'opened-elsewhere' });
    } finally {
      await server.close();
    }
  });

  it('routes_move-routes_records_one_block_result_and_frees_the_slot_on_game_over', async () => {
    const server = await startServerWithBlockSave(
      blockGameState({
        cells: cellsFromRows(INVERTED_CHECKERBOARD_ROWS),
        slots: ['single', 'square-2', null],
        score: 419,
        linesCleared: 17,
        shapesPlaced: 1,
      }),
    );
    try {
      const moved = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
        body: {
          move: { type: 'place-shape', slotIndex: 0, topRow: 0, leftColumn: 0 },
          moveNumber: 0,
        },
      });
      expect(moved.statusCode).toBe(200);
      expect(moved.json()).toMatchObject({
        gameOver: true,
        result: {
          playerId: 'Sam',
          score: 420,
          category: 'standard',
          details: { linesCleared: 17 },
        },
      });
      expect(new SaveSlotsStore(server.database).findSave('block-game', 1)).toBeNull();
      const resultCount = server.database
        .prepare('SELECT COUNT(*) AS count FROM high_scores')
        .get();
      expect(resultCount).toEqual({ count: 1 });
    } finally {
      await server.close();
    }
  });
});
