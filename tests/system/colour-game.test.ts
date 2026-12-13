import { DIFFICULTY_PRESETS, type DifficultyId } from '@local/colour-game';
import { describe, expect, it } from 'vitest';
import { HighScoresStore } from '../../apps/server/src/database/high-scores-store.js';
import { SaveSlotsStore } from '../../apps/server/src/database/save-slots-store.js';
import {
  COLOUR_SAVE_ID,
  colourGameResult,
  colourGameState,
  colourStateFromRows,
  DEVICE_A,
  DEVICE_B,
  insertColourSave,
  insertResult,
  OLD_PLAYED_AT,
  OTHER_COLOUR_SAVE_ID,
} from '../helpers/game-fixtures.js';
import { startInMemoryServer, type InMemoryServer } from '../helpers/server.js';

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

const POPPED_ROWS: readonly string[] = [
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'B..YRBGYRB',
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

async function createPlayer(server: InMemoryServer, playerId: string): Promise<void> {
  const created = await server.app.inject({
    method: 'POST',
    url: '/api/players',
    body: { playerId },
  });
  expect(created.statusCode).toBe(201);
}

async function startServerWithPlayers(players: readonly string[] = ['Sam', 'Ana', 'Lee']) {
  const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
  for (const playerId of players) {
    await createPlayer(server, playerId);
  }
  return server;
}

async function startServerWithSave(
  rows: readonly string[],
  options: {
    readonly slotNumber?: number;
    readonly score?: number;
    readonly saveId?: string;
    readonly difficulty?: DifficultyId;
  } = {},
): Promise<SeededServer> {
  const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
  await createPlayer(server, 'Sam');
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

function startUrl(slotNumber: number): string {
  return `/api/games/colour-game/slots/${String(slotNumber)}`;
}

function saveUrl(slotNumber: number, saveId: string): string {
  return `${startUrl(slotNumber)}/saves/${saveId}`;
}

function movesUrl(slotNumber: number, saveId: string): string {
  return `${saveUrl(slotNumber, saveId)}/moves`;
}

function openUrl(slotNumber: number, saveId: string): string {
  return `${saveUrl(slotNumber, saveId)}/open`;
}

function hasSideTouchingGroup(cells: readonly string[], width: number): boolean {
  for (let index = 0; index < cells.length; index += 1) {
    const colour = cells[index];
    const row = Math.floor(index / width);
    const column = index % width;
    if (column + 1 < width && cells[index + 1] === colour) {
      return true;
    }
    if (row + 1 < width && cells[index + width] === colour) {
      return true;
    }
  }
  return false;
}

describe('SYS-42 Play the Colour Game board and choose a difficulty', () => {
  it('SYS_42_SYS_2_SYS_3_SYS_28_starts_each_preset_and_lists_player_score_tiles_left_and_difficulty', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      await createPlayer(server, 'Sam');
      const difficulties: readonly DifficultyId[] = ['easy', 'normal', 'hard'];
      for (const [index, difficulty] of difficulties.entries()) {
        const slotNumber = index + 1;
        const started = await server.app.inject({
          method: 'POST',
          url: startUrl(slotNumber),
          headers: DEVICE_A,
          body: { playerId: 'Sam', options: { difficulty } },
        });
        expect(started.statusCode).toBe(201);
        const body = started.json<{
          readonly saveId: string;
          readonly slotNumber: number;
          readonly playerId: string;
          readonly moveCount: number;
          readonly state: {
            readonly cells: readonly string[];
            readonly score: number;
            readonly tilesLeft: number;
            readonly difficulty: string;
            readonly randomState: number;
          };
        }>();
        expect(body).toMatchObject({
          slotNumber,
          playerId: 'Sam',
          moveCount: 0,
          state: { score: 0, tilesLeft: 100, difficulty },
        });
        expect(body.state.cells).toHaveLength(100);
        expect(hasSideTouchingGroup(body.state.cells, 10)).toBe(true);
        for (const cell of body.state.cells) {
          expect(DIFFICULTY_PRESETS[difficulty].colours).toContain(cell);
        }
      }

      const listed = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/slots',
      });
      expect(listed.statusCode).toBe(200);
      const slots = listed.json<{
        readonly slots: readonly {
          readonly slotNumber: number;
          readonly save: {
            readonly playerId: string;
            readonly summary: {
              readonly score: number;
              readonly category: string;
              readonly details: { readonly tilesLeft: number };
            };
          } | null;
        }[];
      }>().slots;
      expect(slots).toHaveLength(3);
      for (const [index, difficulty] of difficulties.entries()) {
        expect(slots[index]).toMatchObject({
          slotNumber: index + 1,
          save: {
            playerId: 'Sam',
            summary: {
              score: 0,
              category: difficulty,
              details: { tilesLeft: 100 },
            },
          },
        });
      }

      const refused = await server.app.inject({
        method: 'POST',
        url: '/api/games/colour-game/slots/1',
        headers: DEVICE_A,
        body: { playerId: 'Sam', options: { difficulty: 'extreme' } },
      });
      expect(refused.statusCode).toBe(400);
      expect(refused.json()).toMatchObject({ error: 'invalid-options' });
    } finally {
      await server.close();
    }
  });
});

describe('SYS-4 Continue a saved Colour Game on any device', () => {
  it('SYS_4_SYS_8_SYS_28_opens_the_same_colour_save_on_another_device_and_deletes_only_it', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      await createPlayer(server, 'Sam');
      await createPlayer(server, 'Alex');
      const samState = colourGameState({ score: 1450, difficulty: 'normal' });
      insertColourSave(server.database, {
        slotNumber: 1,
        playerId: 'Sam',
        state: samState,
        saveId: COLOUR_SAVE_ID,
        lastPlayedAt: OLD_PLAYED_AT,
        lockedDeviceId: DEVICE_A['x-device-id'],
      });
      insertColourSave(server.database, {
        slotNumber: 2,
        playerId: 'Alex',
        state: colourGameState({ score: 220, difficulty: 'easy' }),
        saveId: OTHER_COLOUR_SAVE_ID,
      });

      const opened = await server.app.inject({
        method: 'POST',
        url: openUrl(1, COLOUR_SAVE_ID),
        headers: DEVICE_B,
      });
      expect(opened.statusCode).toBe(200);
      expect(opened.json()).toMatchObject({
        saveId: COLOUR_SAVE_ID,
        slotNumber: 1,
        playerId: 'Sam',
        lastPlayedAt: OLD_PLAYED_AT,
        moveCount: 0,
        state: samState,
      });
      expect(new SaveSlotsStore(server.database).findSave('colour-game', 1)?.lockedDeviceId).toBe(
        DEVICE_B['x-device-id'],
      );

      const deleted = await server.app.inject({
        method: 'DELETE',
        url: saveUrl(1, COLOUR_SAVE_ID),
      });
      expect(deleted.statusCode).toBe(204);
      const after = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/slots',
      });
      expect(after.json<{ readonly slots: readonly unknown[] }>().slots).toMatchObject([
        { slotNumber: 1, save: null },
        {
          slotNumber: 2,
          save: { saveId: OTHER_COLOUR_SAVE_ID, playerId: 'Alex' },
        },
        { slotNumber: 3, save: null },
      ]);
    } finally {
      await server.close();
    }
  });

  it('SYS_8_SYS_28_lists_a_broken_colour_save_and_refuses_to_open_it', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      await createPlayer(server, 'Sam');
      const brokenSaveId = insertColourSave(server.database, {
        slotNumber: 2,
        playerId: 'Sam',
        saveId: COLOUR_SAVE_ID,
      });
      insertColourSave(server.database, {
        slotNumber: 1,
        playerId: 'Sam',
        state: colourGameState({ score: 1450 }),
        saveId: OTHER_COLOUR_SAVE_ID,
      });
      server.database
        .prepare('UPDATE save_slots SET state_json = ? WHERE save_id = ?')
        .run('{"unknownField":true}', brokenSaveId);

      const listed = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/slots',
      });
      expect(listed.statusCode).toBe(200);
      const slots = listed.json<{ readonly slots: readonly { readonly save: unknown }[] }>().slots;
      expect(slots[0]?.save).toMatchObject({
        saveId: OTHER_COLOUR_SAVE_ID,
        playerId: 'Sam',
        summary: { score: 1450, category: 'normal', details: { tilesLeft: 100 } },
      });
      expect(slots[1]?.save).toEqual({
        saveId: brokenSaveId,
        playerId: 'Sam',
        lastPlayedAt: OLD_PLAYED_AT,
        broken: true,
      });

      const openBroken = await server.app.inject({
        method: 'POST',
        url: openUrl(2, brokenSaveId),
        headers: DEVICE_B,
      });
      expect(openBroken.statusCode).toBe(500);
      expect(openBroken.json()).toMatchObject({ error: 'broken-save' });
      expect(new SaveSlotsStore(server.database).findSave('colour-game', 2)?.lockedDeviceId).toBe(
        DEVICE_A['x-device-id'],
      );

      const deleted = await server.app.inject({
        method: 'DELETE',
        url: saveUrl(2, brokenSaveId),
      });
      expect(deleted.statusCode).toBe(204);
      const after = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/slots',
      });
      expect(after.json<{ readonly slots: readonly unknown[] }>().slots).toMatchObject([
        { slotNumber: 1, save: { playerId: 'Sam' } },
        { slotNumber: 2, save: null },
        { slotNumber: 3, save: null },
      ]);
    } finally {
      await server.close();
    }
  });

  it('SYS_4_SYS_30_reopens_a_popped_colour_save_on_another_device_and_shows_a_finished_game_in_the_results', async () => {
    const server = await startServerWithPlayers();
    try {
      const poppedState = colourStateFromRows(POPPED_ROWS, { score: 10 });
      const poppedSaveId = insertColourSave(server.database, {
        slotNumber: 1,
        playerId: 'Sam',
        state: poppedState,
        saveId: '123e4567-e89b-12d3-a456-426614174021',
        lockedDeviceId: DEVICE_A['x-device-id'],
      });
      const opened = await server.app.inject({
        method: 'POST',
        url: openUrl(1, poppedSaveId),
        headers: DEVICE_B,
      });
      expect(opened.statusCode).toBe(200);
      expect(opened.json()).toMatchObject({
        state: {
          cells: poppedState.cells,
          score: 10,
          tilesLeft: 98,
          difficulty: 'normal',
        },
      });
      expect(new SaveSlotsStore(server.database).findSave('colour-game', 1)?.lockedDeviceId).toBe(
        DEVICE_B['x-device-id'],
      );

      const endingSaveId = insertColourSave(server.database, {
        slotNumber: 2,
        playerId: 'Sam',
        state: colourStateFromRows(FOUR_LEFT_ROWS, { score: 490 }),
        saveId: '123e4567-e89b-12d3-a456-426614174022',
        lockedDeviceId: DEVICE_B['x-device-id'],
      });
      const moved = await server.app.inject({
        method: 'POST',
        url: movesUrl(2, endingSaveId),
        headers: DEVICE_B,
        body: { move: { type: 'pop', index: 4 }, moveNumber: 0 },
      });
      expect(moved.statusCode).toBe(200);
      expect(moved.json()).toMatchObject({
        gameOver: true,
        result: { playerId: 'Sam', score: 1100, category: 'normal', details: { tilesLeft: 4 } },
      });

      const scores = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/high-scores?category=normal',
      });
      expect(scores.json()).toMatchObject({
        highScores: [
          { playerId: 'Sam', score: 1100, category: 'normal', details: { tilesLeft: 4 } },
        ],
      });
      const bests = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/personal-bests/Sam',
      });
      expect(
        bests
          .json<{ personalBests: { category: string; score: number }[] }>()
          .personalBests.map((result) => [result.category, result.score]),
      ).toEqual([['normal', 1100]]);
    } finally {
      await server.close();
    }
  });
});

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

describe('SYS-9 and SYS-30 Colour Game results', () => {
  it('SYS_9_SYS_30_orders_and_filters_colour_results_and_returns_each_players_best_per_preset', async () => {
    const server = await startServerWithPlayers();
    try {
      insertResult(
        server.database,
        colourGameResult('Sam', 900, 'easy', 37, '2026-01-03T00:00:00.000Z'),
      );
      insertResult(
        server.database,
        colourGameResult('Ana', 900, 'normal', 4, '2026-01-02T00:00:00.000Z'),
      );
      insertResult(
        server.database,
        colourGameResult('Lee', 1200, 'hard', 0, '2026-01-04T00:00:00.000Z'),
      );
      insertResult(
        server.database,
        colourGameResult('Sam', 50, 'hard', 0, '2026-01-05T00:00:00.000Z'),
      );

      const all = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/high-scores',
      });
      expect(all.statusCode).toBe(200);
      expect(
        all
          .json<{
            highScores: { playerId: string; score: number; details: { tilesLeft: number } }[];
          }>()
          .highScores.map((result) => [result.playerId, result.score, result.details.tilesLeft]),
      ).toEqual([
        ['Lee', 1200, 0],
        ['Ana', 900, 4],
        ['Sam', 900, 37],
        ['Sam', 50, 0],
      ]);

      const hard = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/high-scores?category=hard',
      });
      expect(
        hard
          .json<{ highScores: { score: number; category: string }[] }>()
          .highScores.map((result) => [result.category, result.score]),
      ).toEqual([
        ['hard', 1200],
        ['hard', 50],
      ]);

      const bests = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/personal-bests/Sam',
      });
      expect(bests.statusCode).toBe(200);
      expect(
        bests
          .json<{ personalBests: { category: string; score: number }[] }>()
          .personalBests.map((result) => [result.category, result.score]),
      ).toEqual([
        ['easy', 900],
        ['hard', 50],
      ]);

      const unknown = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/high-scores?category=standard',
      });
      expect(unknown.statusCode).toBe(400);
      expect(unknown.json()).toMatchObject({ error: 'unknown-category' });
    } finally {
      await server.close();
    }
  });
});

describe('SYS-8 Colour Game broken records', () => {
  it('SYS_8_omits_unreadable_colour_results_before_the_limit_and_keeps_readable_order', async () => {
    const server = await startServerWithPlayers();
    try {
      insertResult(
        server.database,
        colourGameResult('Sam', 300, 'normal', 4, '2026-01-01T00:00:00.000Z'),
      );
      insertResult(
        server.database,
        colourGameResult('Ana', 200, 'hard', 0, '2026-01-02T00:00:00.000Z'),
      );
      insertResult(
        server.database,
        colourGameResult('Lee', 100, 'easy', 37, '2026-01-03T00:00:00.000Z'),
      );
      const store = new HighScoresStore(server.database);
      store.insertResult({
        gameId: 'colour-game',
        playerIds: ['Sam'],
        score: 900,
        category: 'normal',
        detailsJson: JSON.stringify({ tilesLeft: 9, extra: true }),
        detailsVersion: 1,
        finishedAt: '2026-01-04T00:00:00.000Z',
      });
      store.insertResult({
        gameId: 'colour-game',
        playerIds: ['Ana'],
        score: 800,
        category: 'hard',
        detailsJson: JSON.stringify({ tilesLeft: 'four' }),
        detailsVersion: 1,
        finishedAt: '2026-01-05T00:00:00.000Z',
      });
      store.insertResult({
        gameId: 'colour-game',
        playerIds: ['Lee'],
        score: 700,
        category: 'easy',
        detailsJson: JSON.stringify({ tilesLeft: 37 }),
        detailsVersion: 2,
        finishedAt: '2026-01-06T00:00:00.000Z',
      });

      const limited = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/high-scores?limit=2',
      });
      expect(
        limited
          .json<{ highScores: { score: number }[] }>()
          .highScores.map((result) => result.score),
      ).toEqual([300, 200]);

      const bests = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/personal-bests/Sam',
      });
      expect(
        bests
          .json<{ personalBests: { score: number; category: string }[] }>()
          .personalBests.map((result) => [result.category, result.score]),
      ).toEqual([['normal', 300]]);
    } finally {
      await server.close();
    }
  });

  it('SYS_8_lists_a_broken_colour_save_beside_readable_slots_and_refuses_open_and_move_without_moving_the_lock', async () => {
    const server = await startServerWithPlayers();
    try {
      insertColourSave(server.database, {
        slotNumber: 1,
        playerId: 'Sam',
        saveId: '123e4567-e89b-12d3-a456-426614174011',
      });
      const brokenSaveId = insertColourSave(server.database, {
        slotNumber: 2,
        playerId: 'Ana',
        saveId: '123e4567-e89b-12d3-a456-426614174012',
        lockedDeviceId: DEVICE_A['x-device-id'],
      });
      server.database
        .prepare('UPDATE save_slots SET state_json = ? WHERE save_id = ?')
        .run('{"unknownField":true}', brokenSaveId);

      const listed = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/slots',
      });
      const slots = listed.json<{ slots: { save: unknown }[] }>().slots;
      expect(slots[0]?.save).toMatchObject({
        playerId: 'Sam',
        summary: { category: 'normal', details: { tilesLeft: 100 } },
      });
      expect(slots[1]?.save).toMatchObject({
        saveId: brokenSaveId,
        playerId: 'Ana',
        broken: true,
      });

      const opened = await server.app.inject({
        method: 'POST',
        url: openUrl(2, brokenSaveId),
        headers: DEVICE_B,
      });
      expect(opened.statusCode).toBe(500);
      expect(opened.json()).toMatchObject({ error: 'broken-save' });
      expect(new SaveSlotsStore(server.database).findSave('colour-game', 2)?.lockedDeviceId).toBe(
        DEVICE_A['x-device-id'],
      );

      const moved = await server.app.inject({
        method: 'POST',
        url: movesUrl(2, brokenSaveId),
        headers: DEVICE_A,
        body: { move: { type: 'pop', index: 0 }, moveNumber: 0 },
      });
      expect(moved.statusCode).toBe(500);
      expect(moved.json()).toMatchObject({ error: 'broken-save' });
      expect(new SaveSlotsStore(server.database).findSave('colour-game', 2)?.moveCount).toBe(0);

      const deleted = await server.app.inject({
        method: 'DELETE',
        url: saveUrl(2, brokenSaveId),
      });
      expect(deleted.statusCode).toBe(204);
      expect(new SaveSlotsStore(server.database).findSave('colour-game', 1)).not.toBeNull();
      expect(new SaveSlotsStore(server.database).findSave('colour-game', 2)).toBeNull();
    } finally {
      await server.close();
    }
  });
});
