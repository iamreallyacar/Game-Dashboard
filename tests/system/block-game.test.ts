import { getShape, parseGameState, shapeFitsAnywhere } from '@local/block-game';
import { describe, expect, it } from 'vitest';
import { HighScoresStore } from '../../apps/server/src/database/high-scores-store.js';
import { SaveSlotsStore } from '../../apps/server/src/database/save-slots-store.js';
import { cellsFromRows } from '../../packages/block-game/src/test-support.js';
import { BLOCK_SAVE_ID, blockGameState, DEVICE_A, insertSave } from '../helpers/game-fixtures.js';
import { makeWebAppDir, startInMemoryServer } from '../helpers/server.js';

const ROW_4_AND_COLUMN_7 = [
  '.......0..',
  '.......0..',
  '.......0..',
  '.......0..',
  '0000000.00',
  '.......0..',
  '.......0..',
  '.......0..',
  '.......0..',
  '.......0..',
];

const INVERTED_CHECKERBOARD_ROWS = Array.from({ length: 10 }, (_, row) =>
  row % 2 === 0 ? '.0.0.0.0.0' : '0.0.0.0.0.',
);

interface StartedBlockGame {
  readonly saveId: string;
  readonly state: unknown;
}

interface OpenedBlockSave {
  readonly state: unknown;
  readonly moveCount: number;
}

describe('SYS-17 SYS-18 SYS-19 SYS-20 Block Game board, shapes, fair hands, and placement', () => {
  it('SYS_17_SYS_18_SYS_19_starts_a_10_by_10_block_game_with_three_fixed_shapes_that_all_fit', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      await server.app.inject({
        method: 'POST',
        url: '/api/players',
        body: { playerId: 'Sam' },
      });
      const started = await server.app.inject({
        method: 'POST',
        url: '/api/games/block-game/slots/1',
        headers: DEVICE_A,
        body: { playerId: 'Sam', options: {} },
      });
      expect(started.statusCode).toBe(201);
      const state = parseGameState(started.json<StartedBlockGame>().state);
      expect(state.cells).toHaveLength(100);
      expect(state.cells.every((cell) => cell === null)).toBe(true);
      expect(state.slots.filter((shapeId) => shapeId !== null)).toHaveLength(3);
      for (const shapeId of state.slots) {
        if (shapeId === null) {
          continue;
        }
        const shape = getShape(shapeId);
        expect(shape.width).toBeLessThanOrEqual(5);
        expect(shape.height).toBeLessThanOrEqual(5);
        expect(shape.cells.length).toBeGreaterThan(0);
        expect(shapeFitsAnywhere(state, shapeId)).toBe(true);
      }
    } finally {
      await server.close();
    }
  });

  it('SYS_20_SYS_5_SYS_29_places_one_block_shape_saves_it_without_a_save_action_and_refuses_an_empty_slot', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      await server.app.inject({
        method: 'POST',
        url: '/api/players',
        body: { playerId: 'Sam' },
      });
      const started = await server.app.inject({
        method: 'POST',
        url: '/api/games/block-game/slots/1',
        headers: DEVICE_A,
        body: { playerId: 'Sam', options: {} },
      });
      const startedBody = started.json<StartedBlockGame>();
      const initialState = parseGameState(startedBody.state);
      const movesUrl = `/api/games/block-game/slots/1/saves/${startedBody.saveId}/moves`;
      const openUrl = `/api/games/block-game/slots/1/saves/${startedBody.saveId}/open`;
      const firstShape = initialState.slots[0];
      if (firstShape === null) {
        throw new Error('The started Block Game must hold a first shape');
      }
      const blockCount = getShape(firstShape).cells.length;

      const moved = await server.app.inject({
        method: 'POST',
        url: movesUrl,
        headers: DEVICE_A,
        body: {
          move: { type: 'place-shape', slotIndex: 0, topRow: 0, leftColumn: 0 },
          moveNumber: 0,
        },
      });
      expect(moved.statusCode).toBe(200);
      expect(moved.json()).toEqual({ gameOver: false });

      const opened = await server.app.inject({
        method: 'POST',
        url: openUrl,
        headers: DEVICE_A,
      });
      const openedBody = opened.json<OpenedBlockSave>();
      expect(openedBody.moveCount).toBe(1);
      const state = parseGameState(openedBody.state);
      expect(state.score).toBe(blockCount);
      expect(state.shapesPlaced).toBe(1);
      expect(state.slots[0]).toBeNull();

      const repeated = await server.app.inject({
        method: 'POST',
        url: movesUrl,
        headers: DEVICE_A,
        body: {
          move: { type: 'place-shape', slotIndex: 0, topRow: 0, leftColumn: 0 },
          moveNumber: 0,
        },
      });
      expect(repeated.statusCode).toBe(200);
      expect(repeated.json()).toEqual({ gameOver: false });

      const refused = await server.app.inject({
        method: 'POST',
        url: movesUrl,
        headers: DEVICE_A,
        body: {
          move: { type: 'place-shape', slotIndex: 0, topRow: 0, leftColumn: 0 },
          moveNumber: 1,
        },
      });
      expect(refused.statusCode).toBe(422);
      expect(refused.json()).toMatchObject({ error: 'move-refused', reason: 'slot-empty' });
    } finally {
      await server.close();
    }
  });
});

describe('SYS-21 SYS-22 SYS-9 Block Game line scoring, game over, and results', () => {
  it('SYS_21_clears_rows_and_columns_together_and_scores_the_placement_with_its_new_streak', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      await server.app.inject({
        method: 'POST',
        url: '/api/players',
        body: { playerId: 'Sam' },
      });
      const saveId = insertSave(server.database, {
        gameId: 'block-game',
        slotNumber: 1,
        playerId: 'Sam',
        saveId: BLOCK_SAVE_ID,
        state: blockGameState({
          cells: cellsFromRows(ROW_4_AND_COLUMN_7),
          slots: ['single', 'single', 'single'],
          streak: 2,
          shapesPlaced: 3,
        }),
      });
      const moved = await server.app.inject({
        method: 'POST',
        url: `/api/games/block-game/slots/1/saves/${saveId}/moves`,
        headers: DEVICE_A,
        body: {
          move: { type: 'place-shape', slotIndex: 0, topRow: 4, leftColumn: 7 },
          moveNumber: 0,
        },
      });
      expect(moved.statusCode).toBe(200);
      const opened = await server.app.inject({
        method: 'POST',
        url: `/api/games/block-game/slots/1/saves/${saveId}/open`,
        headers: DEVICE_A,
      });
      const state = parseGameState(opened.json<OpenedBlockSave>().state);
      expect(state.score).toBe(121);
      expect(state.streak).toBe(3);
      expect(state.linesCleared).toBe(2);
      expect(state.cells[47]).toBeNull();
    } finally {
      await server.close();
    }
  });

  it('SYS_22_SYS_9_records_one_standard_result_frees_the_slot_and_lists_the_result_and_personal_best', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      await server.app.inject({
        method: 'POST',
        url: '/api/players',
        body: { playerId: 'Sam' },
      });
      const saveId = insertSave(server.database, {
        gameId: 'block-game',
        slotNumber: 1,
        playerId: 'Sam',
        saveId: BLOCK_SAVE_ID,
        state: blockGameState({
          cells: cellsFromRows(INVERTED_CHECKERBOARD_ROWS),
          slots: ['single', 'square-2', null],
          shapesPlaced: 1,
          score: 419,
          linesCleared: 17,
        }),
      });
      const moved = await server.app.inject({
        method: 'POST',
        url: `/api/games/block-game/slots/1/saves/${saveId}/moves`,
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
      expect(new HighScoresStore(server.database).listTopResults('block-game', null)).toHaveLength(
        1,
      );

      const highScores = await server.app.inject({
        method: 'GET',
        url: '/api/games/block-game/high-scores',
      });
      expect(highScores.json()).toMatchObject({
        highScores: [
          {
            playerId: 'Sam',
            score: 420,
            category: 'standard',
            details: { linesCleared: 17 },
          },
        ],
      });
      const bests = await server.app.inject({
        method: 'GET',
        url: '/api/games/block-game/personal-bests/Sam',
      });
      expect(bests.json()).toMatchObject({
        personalBests: [
          {
            playerId: 'Sam',
            score: 420,
            category: 'standard',
            details: { linesCleared: 17 },
          },
        ],
      });
    } finally {
      await server.close();
    }
  });
});

describe('SYS-1 SYS-36 Block Game and Number Game play pages', () => {
  it('SYS_1_SYS_36_serves_the_browser_app_for_both_play_pages', async () => {
    const server = await startInMemoryServer({ webAppDir: makeWebAppDir() });
    try {
      for (const path of [
        '/games/block-game/slots/1/saves/123e4567-e89b-12d3-a456-426614174000',
        '/games/number-game/slots/1/saves/123e4567-e89b-12d3-a456-426614174000',
      ]) {
        const page = await server.app.inject({ method: 'GET', url: path });
        expect(page.statusCode).toBe(200);
        expect(page.body).toContain('Game Dashboard');
      }
    } finally {
      await server.close();
    }
  });
});
