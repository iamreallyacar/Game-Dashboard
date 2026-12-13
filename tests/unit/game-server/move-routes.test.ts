import { describe, expect, it } from 'vitest';
import { SaveSlotsStore } from '../../../apps/server/src/database/save-slots-store.js';
import { cellsFromRows as blockCellsFromRows } from '../../../packages/block-game/src/test-support.js';
import { cellsFromRows as numberCellsFromRows } from '../../../packages/number-game/src/test-support.js';
import {
  BLOCK_SAVE_ID,
  COLOUR_SAVE_ID,
  DEVICE_A,
  DEVICE_B,
  NUMBER_SAVE_ID,
  blockGameState,
  colourStateFromRows,
  insertColourSave,
  insertSave,
  numberGameState,
} from '../../helpers/game-fixtures.js';
import { startInMemoryServer } from '../../helpers/server.js';

const MATCH = { type: 'match', firstIndex: 0, secondIndex: 1 } as const;
const RESHUFFLE = { type: 'reshuffle' } as const;

const INVERTED_CHECKERBOARD_ROWS = Array.from({ length: 10 }, (_, row) =>
  row % 2 === 0 ? '.0.0.0.0.0' : '0.0.0.0.0.',
);

const FALL_ROWS: readonly string[] = [
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '.R........',
  '.B........',
  '.B........',
  'GRBGYRBGYR',
];

const FOUR_LEFT_ROWS: readonly string[] = [
  'RBGYPP....',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
];

const SELECTION_ROWS: readonly string[] = [
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'BRRYRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
];

interface SaveRouteServer {
  readonly app: Awaited<ReturnType<typeof startInMemoryServer>>['app'];
  readonly database: Awaited<ReturnType<typeof startInMemoryServer>>['database'];
  readonly movesUrl: string;
  readonly openUrl: string;
  close(): Promise<void>;
}

async function startServerWithNumberSave(
  state = numberGameState(),
  options: { readonly moveCount?: number; readonly stateVersion?: number } = {},
): Promise<SaveRouteServer> {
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
    ...(options.moveCount === undefined ? {} : { moveCount: options.moveCount }),
    ...(options.stateVersion === undefined ? {} : { stateVersion: options.stateVersion }),
  });
  return {
    ...server,
    movesUrl: `/api/games/number-game/slots/1/saves/${saveId}/moves`,
    openUrl: `/api/games/number-game/slots/1/saves/${saveId}/open`,
  };
}

async function startServerWithBlockSave(state = blockGameState()): Promise<SaveRouteServer> {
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

async function startServerWithColourSave(
  rows: readonly string[],
  options: { readonly score?: number } = {},
): Promise<SaveRouteServer> {
  const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
  await server.app.inject({ method: 'POST', url: '/api/players', body: { playerId: 'Sam' } });
  const saveId = insertColourSave(server.database, {
    slotNumber: 1,
    playerId: 'Sam',
    state: colourStateFromRows(rows, { score: options.score ?? 0 }),
    saveId: COLOUR_SAVE_ID,
    lockedDeviceId: DEVICE_A['x-device-id'],
  });
  return {
    ...server,
    movesUrl: `/api/games/colour-game/slots/1/saves/${saveId}/moves`,
    openUrl: `/api/games/colour-game/slots/1/saves/${saveId}/open`,
  };
}

interface OpenedNumberSave {
  readonly state: {
    readonly cells: readonly (number | null)[];
    readonly score: number;
    readonly stage: number;
    readonly reshuffleLeft?: number;
  };
  readonly moveCount: number;
}

interface OpenedColourSave {
  readonly state: {
    readonly cells: readonly (string | null)[];
    readonly score: number;
    readonly tilesLeft: number;
    readonly difficulty: string;
    readonly randomState: number;
  };
  readonly moveCount: number;
}

function sortedDigits(cells: readonly (number | null)[]): readonly number[] {
  return cells.filter((cell): cell is number => cell !== null).sort();
}

async function openSave<T>(server: SaveRouteServer): Promise<T> {
  const opened = await server.app.inject({
    method: 'POST',
    url: server.openUrl,
    headers: DEVICE_A,
  });
  expect(opened.statusCode).toBe(200);
  return opened.json<T>();
}

describe('routes/move-routes Number Game', () => {
  it('routes_move-routes_applies_the_next_move_once_and_answers_a_repeat_without_applying_it', async () => {
    const server = await startServerWithNumberSave();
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
    const server = await startServerWithNumberSave();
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
    const server = await startServerWithNumberSave();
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
    const server = await startServerWithNumberSave();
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
    const server = await startServerWithNumberSave(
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

  it('routes_move-routes_applies_a_reshuffle_once_saves_the_spent_use_and_answers_a_repeat', async () => {
    const server = await startServerWithNumberSave(
      numberGameState({
        cells: numberCellsFromRows(['3737......']),
        score: 40,
        stage: 2,
      }),
      { stateVersion: 2 },
    );
    try {
      const first = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
        body: { move: RESHUFFLE, moveNumber: 0 },
      });
      expect(first.statusCode).toBe(200);
      expect(first.json()).toEqual({ gameOver: false });

      const opened = await openSave<OpenedNumberSave>(server);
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
      const reopened = await openSave<OpenedNumberSave>(server);
      expect(reopened.moveCount).toBe(1);
      expect(reopened.state.cells).toEqual(opened.state.cells);
    } finally {
      await server.close();
    }
  });

  it('routes_move-routes_refuses_a_later_reshuffle_with_no_uses_left_without_changing_the_save', async () => {
    const server = await startServerWithNumberSave(
      numberGameState({
        cells: numberCellsFromRows(['3737......']),
        score: 40,
        stage: 2,
      }),
      { stateVersion: 2 },
    );
    try {
      const first = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
        body: { move: RESHUFFLE, moveNumber: 0 },
      });
      expect(first.statusCode).toBe(200);
      const arranged = await openSave<OpenedNumberSave>(server);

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

      const unchanged = await openSave<OpenedNumberSave>(server);
      expect(unchanged.moveCount).toBe(1);
      expect(unchanged.state.cells).toEqual(arranged.state.cells);
      expect(unchanged.state.reshuffleLeft).toBe(0);
      expect(unchanged.state.score).toBe(arranged.state.score);
    } finally {
      await server.close();
    }
  });
});

describe('routes/move-routes Block Game', () => {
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
        cells: blockCellsFromRows(INVERTED_CHECKERBOARD_ROWS),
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

describe('routes/move-routes Colour Game', () => {
  it('routes_move-routes_applies_a_pop_once_stores_the_fallen_board_and_answers_a_continuing_game', async () => {
    const server = await startServerWithColourSave(FALL_ROWS);
    try {
      const first = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
        body: { move: { type: 'pop', index: 71 }, moveNumber: 0 },
      });
      expect(first.statusCode).toBe(200);
      expect(first.json()).toEqual({ gameOver: false });

      const opened = await openSave<OpenedColourSave>(server);
      expect(opened.moveCount).toBe(1);
      expect(opened.state).toEqual({
        cells: colourStateFromRows([
          '..........',
          '..........',
          '..........',
          '..........',
          '..........',
          '..........',
          '..........',
          '..........',
          '.R........',
          'GRBGYRBGYR',
        ]).cells,
        score: 10,
        tilesLeft: 11,
        difficulty: 'normal',
        randomState: 12345,
      });

      const repeated = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
        body: { move: { type: 'pop', index: 71 }, moveNumber: 0 },
      });
      expect(repeated.statusCode).toBe(200);
      expect(repeated.json()).toEqual({ gameOver: false });
      const reopened = await openSave<OpenedColourSave>(server);
      expect(reopened.moveCount).toBe(1);
      expect(reopened.state.cells).toEqual(opened.state.cells);
    } finally {
      await server.close();
    }
  });

  it('routes_move-routes_a_game_ending_pop_records_one_result_with_the_clear_bonus_and_frees_the_slot', async () => {
    const server = await startServerWithColourSave(FOUR_LEFT_ROWS, { score: 490 });
    try {
      const response = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
        body: { move: { type: 'pop', index: 4 }, moveNumber: 0 },
      });
      expect(response.statusCode).toBe(200);
      expect(response.json()).toMatchObject({
        gameOver: true,
        result: {
          playerId: 'Sam',
          score: 1100,
          category: 'normal',
          details: { tilesLeft: 4 },
        },
      });

      expect(new SaveSlotsStore(server.database).findSave('colour-game', 1)).toBeNull();
      const scores = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/high-scores?category=normal',
      });
      expect(scores.statusCode).toBe(200);
      expect(scores.json()).toMatchObject({
        highScores: [
          { playerId: 'Sam', score: 1100, category: 'normal', details: { tilesLeft: 4 } },
        ],
      });
    } finally {
      await server.close();
    }
  });

  it('routes_move-routes_refuses_bad_pops_without_changing_the_save', async () => {
    const server = await startServerWithColourSave(SELECTION_ROWS);
    try {
      const emptyRows = SELECTION_ROWS.map((row, index) => (index === 0 ? `.BGYRBGYRB` : row));
      const emptySaveId = insertColourSave(server.database, {
        slotNumber: 2,
        playerId: 'Sam',
        state: colourStateFromRows(emptyRows),
        saveId: '623e4567-e89b-12d3-a456-426614174000',
        lockedDeviceId: DEVICE_A['x-device-id'],
      });
      const emptyMovesUrl = `/api/games/colour-game/slots/2/saves/${emptySaveId}/moves`;
      const emptyOpenUrl = `/api/games/colour-game/slots/2/saves/${emptySaveId}/open`;

      async function openEmptySave(): Promise<OpenedColourSave> {
        const opened = await server.app.inject({
          method: 'POST',
          url: emptyOpenUrl,
          headers: DEVICE_A,
        });
        expect(opened.statusCode).toBe(200);
        return opened.json<OpenedColourSave>();
      }

      const before = await openEmptySave();

      const empty = await server.app.inject({
        method: 'POST',
        url: emptyMovesUrl,
        headers: DEVICE_A,
        body: { move: { type: 'pop', index: 0 }, moveNumber: 0 },
      });
      expect(empty.statusCode).toBe(422);
      expect(empty.json()).toMatchObject({ error: 'move-refused', reason: 'empty-cell' });

      const isolated = await server.app.inject({
        method: 'POST',
        url: emptyMovesUrl,
        headers: DEVICE_A,
        body: { move: { type: 'pop', index: 3 }, moveNumber: 0 },
      });
      expect(isolated.statusCode).toBe(422);
      expect(isolated.json()).toMatchObject({ error: 'move-refused', reason: 'isolated-tile' });

      const outOfRange = await server.app.inject({
        method: 'POST',
        url: emptyMovesUrl,
        headers: DEVICE_A,
        body: { move: { type: 'pop', index: 100 }, moveNumber: 0 },
      });
      expect(outOfRange.statusCode).toBe(422);
      expect(outOfRange.json()).toMatchObject({
        error: 'move-refused',
        reason: 'cell-out-of-range',
      });

      for (const move of [
        { type: 'pop', index: 21, extra: true },
        { type: 'pop', index: 1.5 },
      ]) {
        const invalid = await server.app.inject({
          method: 'POST',
          url: emptyMovesUrl,
          headers: DEVICE_A,
          body: { move, moveNumber: 0 },
        });
        expect(invalid.statusCode).toBe(400);
        expect(invalid.json()).toMatchObject({ error: 'invalid-move' });
      }

      const opened = await openEmptySave();
      expect(opened.moveCount).toBe(before.moveCount);
      expect(opened.state).toEqual(before.state);
    } finally {
      await server.close();
    }
  });

  it('routes_move-routes_moving_a_broken_colour_save_returns_broken_save_and_leaves_the_save_unchanged', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      await server.app.inject({ method: 'POST', url: '/api/players', body: { playerId: 'Sam' } });
      const saveId = insertColourSave(server.database, {
        slotNumber: 1,
        playerId: 'Sam',
        saveId: '123e4567-e89b-12d3-a456-426614174099',
        lockedDeviceId: DEVICE_A['x-device-id'],
      });
      server.database
        .prepare('UPDATE save_slots SET state_json = ? WHERE save_id = ?')
        .run('{"unknownField":true}', saveId);
      const before = new SaveSlotsStore(server.database).findSave('colour-game', 1);

      const moved = await server.app.inject({
        method: 'POST',
        url: `/api/games/colour-game/slots/1/saves/${saveId}/moves`,
        headers: DEVICE_A,
        body: { move: { type: 'pop', index: 0 }, moveNumber: 0 },
      });
      expect(moved.statusCode).toBe(500);
      expect(moved.json()).toMatchObject({ error: 'broken-save' });

      const after = new SaveSlotsStore(server.database).findSave('colour-game', 1);
      expect(after).toEqual(before);
      expect(after?.stateJson).toBe('{"unknownField":true}');
      expect(after?.moveCount).toBe(0);
    } finally {
      await server.close();
    }
  });
});
