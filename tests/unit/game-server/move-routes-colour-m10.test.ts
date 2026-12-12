import { describe, expect, it } from 'vitest';
import { SaveSlotsStore } from '../../../apps/server/src/database/save-slots-store.js';
import { startInMemoryServer } from '../../helpers/server.js';
import { DEVICE_A } from '../../helpers/m2.js';
import { COLOUR_SAVE_ID, insertColourSave } from '../../helpers/m9.js';
import { colourStateFromRows } from '../../helpers/m10.js';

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

interface TestServer {
  readonly server: Awaited<ReturnType<typeof startInMemoryServer>>;
  readonly movesUrl: string;
  readonly openUrl: string;
}

async function startServerWithSave(
  rows: readonly string[],
  options: { readonly score?: number } = {},
): Promise<TestServer> {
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
    server,
    movesUrl: `/api/games/colour-game/slots/1/saves/${saveId}/moves`,
    openUrl: `/api/games/colour-game/slots/1/saves/${saveId}/open`,
  };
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

async function openSave(testServer: TestServer): Promise<OpenedColourSave> {
  const opened = await testServer.server.app.inject({
    method: 'POST',
    url: testServer.openUrl,
    headers: DEVICE_A,
  });
  expect(opened.statusCode).toBe(200);
  return opened.json<OpenedColourSave>();
}

describe('routes/move-routes Colour Game pop', () => {
  it('routes_move-routes_applies_a_pop_once_stores_the_fallen_board_and_answers_a_continuing_game', async () => {
    const testServer = await startServerWithSave(FALL_ROWS);
    try {
      const first = await testServer.server.app.inject({
        method: 'POST',
        url: testServer.movesUrl,
        headers: DEVICE_A,
        body: { move: { type: 'pop', index: 71 }, moveNumber: 0 },
      });
      expect(first.statusCode).toBe(200);
      expect(first.json()).toEqual({ gameOver: false });

      const opened = await openSave(testServer);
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

      const repeated = await testServer.server.app.inject({
        method: 'POST',
        url: testServer.movesUrl,
        headers: DEVICE_A,
        body: { move: { type: 'pop', index: 71 }, moveNumber: 0 },
      });
      expect(repeated.statusCode).toBe(200);
      expect(repeated.json()).toEqual({ gameOver: false });
      const reopened = await openSave(testServer);
      expect(reopened.moveCount).toBe(1);
      expect(reopened.state.cells).toEqual(opened.state.cells);
    } finally {
      await testServer.server.close();
    }
  });

  it('routes_move-routes_a_game_ending_pop_records_one_result_with_the_clear_bonus_and_frees_the_slot', async () => {
    const testServer = await startServerWithSave(FOUR_LEFT_ROWS, { score: 490 });
    try {
      const response = await testServer.server.app.inject({
        method: 'POST',
        url: testServer.movesUrl,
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

      expect(new SaveSlotsStore(testServer.server.database).findSave('colour-game', 1)).toBeNull();
      const scores = await testServer.server.app.inject({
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
      await testServer.server.close();
    }
  });

  it('routes_move-routes_refuses_bad_pops_without_changing_the_save', async () => {
    const testServer = await startServerWithSave(SELECTION_ROWS);
    try {
      const emptyRows = SELECTION_ROWS.map((row, index) => (index === 0 ? `.BGYRBGYRB` : row));
      const emptySaveId = insertColourSave(testServer.server.database, {
        slotNumber: 2,
        playerId: 'Sam',
        state: colourStateFromRows(emptyRows),
        saveId: '623e4567-e89b-12d3-a456-426614174000',
        lockedDeviceId: DEVICE_A['x-device-id'],
      });
      const emptyMovesUrl = `/api/games/colour-game/slots/2/saves/${emptySaveId}/moves`;
      const emptyOpenUrl = `/api/games/colour-game/slots/2/saves/${emptySaveId}/open`;

      async function openEmptySave(): Promise<OpenedColourSave> {
        const opened = await testServer.server.app.inject({
          method: 'POST',
          url: emptyOpenUrl,
          headers: DEVICE_A,
        });
        expect(opened.statusCode).toBe(200);
        return opened.json<OpenedColourSave>();
      }

      const before = await openEmptySave();

      const empty = await testServer.server.app.inject({
        method: 'POST',
        url: emptyMovesUrl,
        headers: DEVICE_A,
        body: { move: { type: 'pop', index: 0 }, moveNumber: 0 },
      });
      expect(empty.statusCode).toBe(422);
      expect(empty.json()).toMatchObject({ error: 'move-refused', reason: 'empty-cell' });

      const isolated = await testServer.server.app.inject({
        method: 'POST',
        url: emptyMovesUrl,
        headers: DEVICE_A,
        body: { move: { type: 'pop', index: 3 }, moveNumber: 0 },
      });
      expect(isolated.statusCode).toBe(422);
      expect(isolated.json()).toMatchObject({ error: 'move-refused', reason: 'isolated-tile' });

      const outOfRange = await testServer.server.app.inject({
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
        const invalid = await testServer.server.app.inject({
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
      await testServer.server.close();
    }
  });
});
