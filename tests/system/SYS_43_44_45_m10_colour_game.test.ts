import { describe, expect, it } from 'vitest';
import { SaveSlotsStore } from '../../apps/server/src/database/save-slots-store.js';
import { startInMemoryServer, type InMemoryServer } from '../helpers/server.js';
import { DEVICE_A } from '../helpers/m2.js';
import { insertColourSave } from '../helpers/m9.js';
import { colourStateFromRows } from '../helpers/m10.js';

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

const CLOSE_COLUMNS_ROWS: readonly string[] = [
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '...RR.....',
  'GYBBBBGYRG',
];

const CLOSED_COLUMNS_ROWS: readonly string[] = [
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  'GYRRGYRG..',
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

const ZERO_LEFT_ROWS: readonly string[] = [
  'PP........',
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

const TWELVE_LEFT_ROWS: readonly string[] = [
  'PP........',
  '..........',
  '..........',
  '..........',
  '..RBGY....',
  '..GYRB....',
  '..RBGY....',
  '..........',
  '..........',
  '..........',
];

interface SeededServer {
  readonly server: InMemoryServer;
  readonly saveId: string;
}

async function startServerWithSave(
  rows: readonly string[],
  options: {
    readonly slotNumber?: number;
    readonly score?: number;
    readonly saveId?: string;
    readonly difficulty?: 'easy' | 'normal' | 'hard';
  } = {},
): Promise<SeededServer> {
  const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
  await server.app.inject({ method: 'POST', url: '/api/players', body: { playerId: 'Sam' } });
  const saveId = insertColourSave(server.database, {
    slotNumber: options.slotNumber ?? 1,
    playerId: 'Sam',
    state: colourStateFromRows(rows, {
      score: options.score ?? 0,
      difficulty: options.difficulty ?? 'normal',
    }),
    saveId: options.saveId ?? '723e4567-e89b-12d3-a456-426614174000',
    lockedDeviceId: DEVICE_A['x-device-id'],
  });
  return { server, saveId };
}

function movesUrl(slotNumber: number, saveId: string): string {
  return `/api/games/colour-game/slots/${String(slotNumber)}/saves/${saveId}/moves`;
}

function openUrl(slotNumber: number, saveId: string): string {
  return `/api/games/colour-game/slots/${String(slotNumber)}/saves/${saveId}/open`;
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

describe('SYS-43 Select and pop connected groups with two selections', () => {
  it('SYS_43_SYS_29_applies_a_pop_and_refuses_bad_pops_without_changing_the_save', async () => {
    const { server, saveId } = await startServerWithSave(SELECTION_ROWS);
    try {
      const popped = await server.app.inject({
        method: 'POST',
        url: movesUrl(1, saveId),
        headers: DEVICE_A,
        body: { move: { type: 'pop', index: 21 }, moveNumber: 0 },
      });
      expect(popped.statusCode).toBe(200);
      expect(popped.json()).toEqual({ gameOver: false });

      const opened = await server.app.inject({
        method: 'POST',
        url: openUrl(1, saveId),
        headers: DEVICE_A,
      });
      expect(opened.statusCode).toBe(200);
      const save = opened.json<OpenedColourSave>();
      expect(save.moveCount).toBe(1);
      expect(save.state).toMatchObject({ score: 10, tilesLeft: 98, difficulty: 'normal' });
      expect(save.state.cells.filter((cell) => cell === null)).toHaveLength(2);

      const isolated = await server.app.inject({
        method: 'POST',
        url: movesUrl(1, saveId),
        headers: DEVICE_A,
        body: { move: { type: 'pop', index: 3 }, moveNumber: 1 },
      });
      expect(isolated.statusCode).toBe(422);
      expect(isolated.json()).toMatchObject({
        error: 'move-refused',
        reason: 'isolated-tile',
      });

      const outOfRange = await server.app.inject({
        method: 'POST',
        url: movesUrl(1, saveId),
        headers: DEVICE_A,
        body: { move: { type: 'pop', index: 100 }, moveNumber: 1 },
      });
      expect(outOfRange.statusCode).toBe(422);
      expect(outOfRange.json()).toMatchObject({
        error: 'move-refused',
        reason: 'cell-out-of-range',
      });

      const invalid = await server.app.inject({
        method: 'POST',
        url: movesUrl(1, saveId),
        headers: DEVICE_A,
        body: { move: { type: 'pop', index: 21, extra: true }, moveNumber: 1 },
      });
      expect(invalid.statusCode).toBe(400);
      expect(invalid.json()).toMatchObject({ error: 'invalid-move' });

      const unchanged = await server.app.inject({
        method: 'POST',
        url: openUrl(1, saveId),
        headers: DEVICE_A,
      });
      expect(unchanged.json<OpenedColourSave>().moveCount).toBe(1);
      expect(unchanged.json<OpenedColourSave>().state).toEqual(save.state);
    } finally {
      await server.close();
    }
  });
});

describe('SYS-44 Let tiles fall and close empty columns', () => {
  it('SYS_44_SYS_29_closes_several_empty_columns_after_a_pop_and_keeps_100_cells', async () => {
    const { server, saveId } = await startServerWithSave(CLOSE_COLUMNS_ROWS);
    try {
      const popped = await server.app.inject({
        method: 'POST',
        url: movesUrl(1, saveId),
        headers: DEVICE_A,
        body: { move: { type: 'pop', index: 92 }, moveNumber: 0 },
      });
      expect(popped.statusCode).toBe(200);
      expect(popped.json()).toEqual({ gameOver: false });

      const opened = await server.app.inject({
        method: 'POST',
        url: openUrl(1, saveId),
        headers: DEVICE_A,
      });
      expect(opened.statusCode).toBe(200);
      const state = opened.json<OpenedColourSave>().state;
      expect(state.cells).toEqual(colourStateFromRows(CLOSED_COLUMNS_ROWS).cells);
      expect(state.cells).toHaveLength(100);
      expect(state).toMatchObject({ score: 60, tilesLeft: 8, difficulty: 'normal' });
    } finally {
      await server.close();
    }
  });
});

describe('SYS-45 Score Colour Game pops and finish a game', () => {
  it('SYS_45_SYS_29_records_one_result_with_the_clear_bonus_and_frees_the_slot', async () => {
    const { server, saveId } = await startServerWithSave(FOUR_LEFT_ROWS, { score: 490 });
    try {
      const response = await server.app.inject({
        method: 'POST',
        url: movesUrl(1, saveId),
        headers: DEVICE_A,
        body: { move: { type: 'pop', index: 4 }, moveNumber: 0 },
      });
      expect(response.statusCode).toBe(200);
      expect(response.json()).toMatchObject({
        gameOver: true,
        result: { score: 1100, category: 'normal', details: { tilesLeft: 4 } },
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

  it('SYS_45_adds_1000_when_the_board_is_cleared_and_no_bonus_when_12_tiles_remain', async () => {
    const cleared = await startServerWithSave(ZERO_LEFT_ROWS, {
      slotNumber: 1,
      saveId: '823e4567-e89b-12d3-a456-426614174000',
    });
    try {
      const response = await cleared.server.app.inject({
        method: 'POST',
        url: movesUrl(1, cleared.saveId),
        headers: DEVICE_A,
        body: { move: { type: 'pop', index: 0 }, moveNumber: 0 },
      });
      expect(response.statusCode).toBe(200);
      expect(response.json()).toMatchObject({
        gameOver: true,
        result: { score: 1010, details: { tilesLeft: 0 } },
      });
    } finally {
      await cleared.server.close();
    }

    const twelve = await startServerWithSave(TWELVE_LEFT_ROWS, {
      slotNumber: 1,
      score: 890,
      saveId: '923e4567-e89b-12d3-a456-426614174000',
    });
    try {
      const response = await twelve.server.app.inject({
        method: 'POST',
        url: movesUrl(1, twelve.saveId),
        headers: DEVICE_A,
        body: { move: { type: 'pop', index: 0 }, moveNumber: 0 },
      });
      expect(response.statusCode).toBe(200);
      expect(response.json()).toMatchObject({
        gameOver: true,
        result: { score: 900, details: { tilesLeft: 12 } },
      });
    } finally {
      await twelve.server.close();
    }
  });
});
