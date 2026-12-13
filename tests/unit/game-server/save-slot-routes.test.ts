import { DIFFICULTY_PRESETS, type DifficultyId } from '@local/colour-game';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { HighScoresStore } from '../../../apps/server/src/database/high-scores-store.js';
import { openDatabase } from '../../../apps/server/src/database/open-database.js';
import { PlayersStore } from '../../../apps/server/src/database/players-store.js';
import { SaveSlotsStore } from '../../../apps/server/src/database/save-slots-store.js';
import { cellsFromRows as numberCellsFromRows } from '../../../packages/number-game/src/test-support.js';
import {
  COLOUR_SAVE_ID,
  DEVICE_A,
  DEVICE_B,
  FIXED_PLAYED_AT,
  NUMBER_SAVE_ID,
  OLD_PLAYED_AT,
  OTHER_COLOUR_SAVE_ID,
  colourGameState,
  colourStateFromRows,
  insertColourSave,
  insertResult,
  insertSave,
  numberGameResult,
  numberGameState,
} from '../../helpers/game-fixtures.js';
import { makeTempFolder as createTempFolder, startInMemoryServer } from '../../helpers/server.js';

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

const tempFolders: string[] = [];

function makeTempFolder(): string {
  const folder = createTempFolder('game-dashboard-save-slots-');
  tempFolders.push(folder);
  return folder;
}

afterEach(() => {
  for (const folder of tempFolders.splice(0)) {
    rmSync(folder, { recursive: true, force: true });
  }
});

async function startServerWithPlayers(
  saveSlotsPerGame = 10,
  players: readonly string[] = ['Sam', 'Ana'],
) {
  const server = await startInMemoryServer({ saveSlotsPerGame });
  for (const playerId of players) {
    const created = await server.app.inject({
      method: 'POST',
      url: '/api/players',
      body: { playerId },
    });
    expect(created.statusCode).toBe(201);
  }
  return server;
}

function numberSaveUrl(slotNumber: number, saveId: string): string {
  return `/api/games/number-game/slots/${String(slotNumber)}/saves/${saveId}`;
}

function colourStartUrl(slotNumber: number): string {
  return `/api/games/colour-game/slots/${String(slotNumber)}`;
}

function colourSaveUrl(slotNumber: number, saveId: string): string {
  return `${colourStartUrl(slotNumber)}/saves/${saveId}`;
}

interface StartedColourSave {
  readonly saveId: string;
  readonly slotNumber: number;
  readonly playerId: string;
  readonly lastPlayedAt: string;
  readonly moveCount: number;
  readonly state: {
    readonly cells: readonly string[];
    readonly score: number;
    readonly tilesLeft: number;
    readonly difficulty: string;
    readonly randomState: number;
  };
}

describe('routes/save-slot-routes listing', () => {
  it('routes_save-slot-routes_lists_configured_slots_with_readable_summaries_and_hides_an_extra_save', async () => {
    const server = await startServerWithPlayers(3);
    try {
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state: numberGameState({ score: 840, stage: 6 }),
        saveId: NUMBER_SAVE_ID,
        lastPlayedAt: FIXED_PLAYED_AT,
      });
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 4,
        playerId: 'Sam',
        state: numberGameState(),
      });

      const listed = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/slots',
      });
      expect(listed.statusCode).toBe(200);
      const body = listed.json<{ slots: unknown[] }>();
      expect(body.slots).toEqual([
        {
          slotNumber: 1,
          save: {
            saveId: NUMBER_SAVE_ID,
            playerId: 'Sam',
            lastPlayedAt: FIXED_PLAYED_AT,
            summary: {
              score: 840,
              category: 'normal',
              details: { stage: 6, difficulty: 'normal' },
            },
          },
        },
        { slotNumber: 2, save: null },
        { slotNumber: 3, save: null },
      ]);
    } finally {
      await server.close();
    }
  });

  it('routes_save-slot-routes_lists_a_broken_save_and_deletes_only_that_save', async () => {
    const server = await startServerWithPlayers(3);
    try {
      const brokenSaveId = insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 2,
        playerId: 'Sam',
        state: numberGameState(),
        saveId: '123e4567-e89b-12d3-a456-426614174002',
        lastPlayedAt: FIXED_PLAYED_AT,
      });
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Ana',
        state: numberGameState({ score: 30 }),
        saveId: '123e4567-e89b-12d3-a456-426614174001',
      });
      server.database
        .prepare('UPDATE save_slots SET state_json = ? WHERE save_id = ?')
        .run('{"unknownField":true}', brokenSaveId);

      const listed = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/slots',
      });
      expect(listed.statusCode).toBe(200);
      const slots = listed.json<{ slots: { slotNumber: number; save: unknown }[] }>().slots;
      expect(slots[0]?.save).toMatchObject({ playerId: 'Ana', summary: { score: 30 } });
      expect(slots[1]?.save).toEqual({
        saveId: brokenSaveId,
        playerId: 'Sam',
        lastPlayedAt: FIXED_PLAYED_AT,
        broken: true,
      });

      const deleted = await server.app.inject({
        method: 'DELETE',
        url: numberSaveUrl(2, brokenSaveId),
      });
      expect(deleted.statusCode).toBe(204);
      const afterDelete = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/slots',
      });
      expect(afterDelete.json<{ slots: unknown[] }>().slots).toMatchObject([
        { slotNumber: 1, save: { playerId: 'Ana' } },
        { slotNumber: 2, save: null },
        { slotNumber: 3, save: null },
      ]);
    } finally {
      await server.close();
    }
  });
});

describe('routes/save-slot-routes start, open, delete, and persistence', () => {
  it('database_open-database_persists_saves_and_high_scores_across_a_reopen', () => {
    const dataDir = join(makeTempFolder(), 'nested', 'data');
    const first = openDatabase(dataDir);
    new PlayersStore(first).createPlayer('Sam', FIXED_PLAYED_AT);
    insertSave(first, {
      gameId: 'number-game',
      slotNumber: 1,
      playerId: 'Sam',
      state: numberGameState({ score: 20 }),
      saveId: NUMBER_SAVE_ID,
    });
    insertResult(first, numberGameResult('Sam', 840, FIXED_PLAYED_AT));
    first.close();

    const second = openDatabase(dataDir);
    try {
      expect(new SaveSlotsStore(second).findSave('number-game', 1)).toMatchObject({
        saveId: NUMBER_SAVE_ID,
        playerId: 'Sam',
      });
      expect(new PlayersStore(second).listPlayerIds()).toEqual(['Sam']);
      expect(new HighScoresStore(second).listTopResults('number-game', null)).toMatchObject([
        { playerIds: ['Sam'], score: 840 },
      ]);
    } finally {
      second.close();
    }
  });

  it('request-schemas_rejects_a_slot_below_one_with_invalid_request', async () => {
    const server = await startServerWithPlayers();
    try {
      const response = await server.app.inject({
        method: 'POST',
        url: '/api/games/number-game/slots/0',
        headers: DEVICE_A,
        body: { playerId: 'Sam', options: { difficulty: 'easy' } },
      });
      expect(response.statusCode).toBe(400);
      expect(response.json()).toMatchObject({ error: 'invalid-request' });
    } finally {
      await server.close();
    }
  });

  it('routes_save-slot-routes_starts_a_game_in_an_empty_slot_and_refuses_bad_starts', async () => {
    const server = await startServerWithPlayers(3);
    try {
      const started = await server.app.inject({
        method: 'POST',
        url: '/api/games/number-game/slots/2',
        headers: DEVICE_A,
        body: { playerId: 'Sam', options: { difficulty: 'easy' } },
      });
      expect(started.statusCode).toBe(201);
      const opened = started.json<{
        saveId: string;
        slotNumber: number;
        playerId: string;
        moveCount: number;
        state: unknown;
        lastPlayedAt: string;
      }>();
      expect(opened.saveId).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
      );
      expect(opened).toMatchObject({ slotNumber: 2, playerId: 'Sam', moveCount: 0 });
      expect(new Date(opened.lastPlayedAt).toISOString()).toBe(opened.lastPlayedAt);
      expect(opened.state).toMatchObject({ difficulty: 'easy', stage: 1 });
      expect(new SaveSlotsStore(server.database).findSave('number-game', 2)?.lockedDeviceId).toBe(
        DEVICE_A['x-device-id'],
      );

      const used = await server.app.inject({
        method: 'POST',
        url: '/api/games/number-game/slots/2',
        headers: DEVICE_A,
        body: { playerId: 'Sam', options: { difficulty: 'easy' } },
      });
      expect(used.statusCode).toBe(409);
      expect(used.json()).toMatchObject({ error: 'slot-in-use' });

      for (const attempt of [
        {
          url: '/api/games/number-game/slots/1',
          body: { playerId: 'Nobody', options: { difficulty: 'easy' } },
          status: 404,
          error: 'unknown-player',
        },
        {
          url: '/api/games/number-game/slots/1',
          body: { playerId: 'Sam', options: { difficulty: 'extreme' } },
          status: 400,
          error: 'invalid-options',
        },
        {
          url: '/api/games/chess/slots/1',
          body: { playerId: 'Sam', options: { difficulty: 'easy' } },
          status: 404,
          error: 'unknown-game',
        },
        {
          url: '/api/games/number-game/slots/4',
          body: { playerId: 'Sam', options: { difficulty: 'easy' } },
          status: 404,
          error: 'unknown-slot',
        },
      ] as const) {
        const response = await server.app.inject({
          method: 'POST',
          url: attempt.url,
          headers: DEVICE_A,
          body: attempt.body,
        });
        expect(response.statusCode).toBe(attempt.status);
        expect(response.json()).toMatchObject({ error: attempt.error });
      }

      const missingDevice = await server.app.inject({
        method: 'POST',
        url: '/api/games/number-game/slots/1',
        body: { playerId: 'Sam', options: { difficulty: 'easy' } },
      });
      expect(missingDevice.statusCode).toBe(400);
    } finally {
      await server.close();
    }
  });

  it('routes_save-slot-routes_opens_a_save_and_moves_only_the_lock', async () => {
    const server = await startServerWithPlayers(3);
    try {
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state: numberGameState({ score: 20 }),
        saveId: NUMBER_SAVE_ID,
        lockedDeviceId: DEVICE_A['x-device-id'],
        lastPlayedAt: OLD_PLAYED_AT,
      });

      const opened = await server.app.inject({
        method: 'POST',
        url: `${numberSaveUrl(1, NUMBER_SAVE_ID)}/open`,
        headers: DEVICE_B,
      });
      expect(opened.statusCode).toBe(200);
      expect(opened.json()).toMatchObject({
        saveId: NUMBER_SAVE_ID,
        slotNumber: 1,
        playerId: 'Sam',
        lastPlayedAt: OLD_PLAYED_AT,
        moveCount: 0,
      });
      expect(new SaveSlotsStore(server.database).findSave('number-game', 1)).toMatchObject({
        lockedDeviceId: DEVICE_B['x-device-id'],
        lastPlayedAt: OLD_PLAYED_AT,
        moveCount: 0,
        stateJson: JSON.stringify(numberGameState({ score: 20 })),
        stateVersion: 3,
      });
    } finally {
      await server.close();
    }
  });

  it('routes_save-slot-routes_refuses_a_stale_or_empty_save_before_any_lock_change', async () => {
    const server = await startServerWithPlayers(3);
    try {
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state: numberGameState(),
        saveId: NUMBER_SAVE_ID,
        lockedDeviceId: DEVICE_A['x-device-id'],
      });
      const stale = await server.app.inject({
        method: 'POST',
        url: `${numberSaveUrl(1, '123e4567-e89b-12d3-a456-426614174099')}/open`,
        headers: DEVICE_B,
      });
      expect(stale.statusCode).toBe(410);
      expect(stale.json()).toMatchObject({ error: 'save-gone' });
      const empty = await server.app.inject({
        method: 'POST',
        url: `${numberSaveUrl(2, NUMBER_SAVE_ID)}/open`,
        headers: DEVICE_B,
      });
      expect(empty.statusCode).toBe(410);
      expect(empty.json()).toMatchObject({ error: 'save-gone' });
      expect(new SaveSlotsStore(server.database).findSave('number-game', 1)?.lockedDeviceId).toBe(
        DEVICE_A['x-device-id'],
      );

      const missingDevice = await server.app.inject({
        method: 'POST',
        url: `${numberSaveUrl(1, NUMBER_SAVE_ID)}/open`,
      });
      expect(missingDevice.statusCode).toBe(400);
    } finally {
      await server.close();
    }
  });

  it('routes_save-slot-routes_reports_a_broken_save_without_moving_the_lock', async () => {
    const server = await startServerWithPlayers(3);
    try {
      const saveId = insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state: numberGameState(),
        saveId: NUMBER_SAVE_ID,
        lockedDeviceId: DEVICE_A['x-device-id'],
      });
      server.database
        .prepare('UPDATE save_slots SET state_json = ? WHERE save_id = ?')
        .run('{"unknownField":true}', saveId);

      const opened = await server.app.inject({
        method: 'POST',
        url: `${numberSaveUrl(1, saveId)}/open`,
        headers: DEVICE_B,
      });
      expect(opened.statusCode).toBe(500);
      expect(opened.json()).toMatchObject({ error: 'broken-save' });
      expect(new SaveSlotsStore(server.database).findSave('number-game', 1)?.lockedDeviceId).toBe(
        DEVICE_A['x-device-id'],
      );
    } finally {
      await server.close();
    }
  });

  it('routes_save-slot-routes_deletes_only_the_named_save_without_a_device_header', async () => {
    const server = await startServerWithPlayers(3);
    try {
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state: numberGameState(),
        saveId: NUMBER_SAVE_ID,
      });
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 2,
        playerId: 'Ana',
        state: numberGameState(),
        saveId: '123e4567-e89b-12d3-a456-426614174002',
      });
      const deleted = await server.app.inject({
        method: 'DELETE',
        url: numberSaveUrl(1, NUMBER_SAVE_ID),
      });
      expect(deleted.statusCode).toBe(204);
      const saves = new SaveSlotsStore(server.database);
      expect(saves.findSave('number-game', 1)).toBeNull();
      expect(saves.findSave('number-game', 2)).not.toBeNull();
    } finally {
      await server.close();
    }
  });
});

describe('routes/save-slot-routes Reshuffle', () => {
  it('routes_save-slot-routes_reopens_a_save_after_a_reshuffle_with_the_rearranged_board_and_no_uses_left', async () => {
    const server = await startServerWithPlayers(3, ['Sam']);
    try {
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state: numberGameState({
          cells: numberCellsFromRows(['1234567891', '234567....']),
          score: 40,
          stage: 2,
        }),
        saveId: NUMBER_SAVE_ID,
        stateVersion: 2,
      });

      const moved = await server.app.inject({
        method: 'POST',
        url: `${numberSaveUrl(1, NUMBER_SAVE_ID)}/moves`,
        headers: DEVICE_A,
        body: { move: { type: 'reshuffle' }, moveNumber: 0 },
      });
      expect(moved.statusCode).toBe(200);

      const opened = await server.app.inject({
        method: 'POST',
        url: `${numberSaveUrl(1, NUMBER_SAVE_ID)}/open`,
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
    const server = await startServerWithPlayers(3, ['Sam']);
    try {
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state: numberGameState({
          cells: numberCellsFromRows(['55........']),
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
        url: `${numberSaveUrl(1, NUMBER_SAVE_ID)}/open`,
        headers: DEVICE_A,
      });
      expect(opened.statusCode).toBe(200);
      expect(opened.json()).toMatchObject({
        state: {
          cells: numberCellsFromRows(['55........']),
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

describe('routes/save-slot-routes Colour Game', () => {
  it('routes_save-slot-routes_starts_a_colour_game_on_every_preset_with_this_device_as_holder', async () => {
    const server = await startServerWithPlayers(3, ['Sam', 'Alex']);
    try {
      const difficulties: readonly DifficultyId[] = ['easy', 'normal', 'hard'];
      for (const [index, difficulty] of difficulties.entries()) {
        const slotNumber = index + 1;
        const started = await server.app.inject({
          method: 'POST',
          url: colourStartUrl(slotNumber),
          headers: DEVICE_A,
          body: { playerId: 'Sam', options: { difficulty } },
        });
        expect(started.statusCode).toBe(201);
        const body = started.json<StartedColourSave>();
        expect(body).toMatchObject({
          slotNumber,
          playerId: 'Sam',
          moveCount: 0,
          state: { score: 0, tilesLeft: 100, difficulty },
        });
        expect(body.state.cells).toHaveLength(100);
        for (const cell of body.state.cells) {
          expect(DIFFICULTY_PRESETS[difficulty].colours).toContain(cell);
        }
        expect(
          new SaveSlotsStore(server.database).findSave('colour-game', slotNumber)?.lockedDeviceId,
        ).toBe(DEVICE_A['x-device-id']);
      }
    } finally {
      await server.close();
    }
  });

  it('routes_save-slot-routes_lists_opens_on_another_device_and_deletes_only_the_colour_save', async () => {
    const server = await startServerWithPlayers(3, ['Sam', 'Alex']);
    try {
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

      const listed = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/slots',
      });
      expect(listed.statusCode).toBe(200);
      const slots = listed.json<{
        readonly slots: readonly {
          readonly slotNumber: number;
          readonly save: {
            readonly saveId: string;
            readonly playerId: string;
            readonly lastPlayedAt: string;
            readonly summary: {
              readonly score: number;
              readonly category: string;
              readonly details: { readonly tilesLeft: number };
            };
          } | null;
        }[];
      }>().slots;
      expect(slots).toHaveLength(3);
      expect(slots[0]).toMatchObject({
        slotNumber: 1,
        save: {
          saveId: COLOUR_SAVE_ID,
          playerId: 'Sam',
          lastPlayedAt: OLD_PLAYED_AT,
          summary: {
            score: 1450,
            category: 'normal',
            details: { tilesLeft: 100 },
          },
        },
      });
      expect(slots[1]).toMatchObject({
        slotNumber: 2,
        save: { saveId: OTHER_COLOUR_SAVE_ID, playerId: 'Alex' },
      });
      expect(slots[2]).toEqual({ slotNumber: 3, save: null });

      const opened = await server.app.inject({
        method: 'POST',
        url: `${colourSaveUrl(1, COLOUR_SAVE_ID)}/open`,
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
        url: colourSaveUrl(1, COLOUR_SAVE_ID),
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

  it('routes_save-slot-routes_reopening_a_colour_save_after_a_pop_returns_the_fallen_board_score_tiles_left_and_difficulty', async () => {
    const server = await startServerWithPlayers(3, ['Sam']);
    try {
      insertColourSave(server.database, {
        slotNumber: 1,
        playerId: 'Sam',
        state: colourStateFromRows(POPPED_ROWS, { score: 10 }),
        saveId: COLOUR_SAVE_ID,
        lockedDeviceId: DEVICE_A['x-device-id'],
      });

      const opened = await server.app.inject({
        method: 'POST',
        url: `${colourSaveUrl(1, COLOUR_SAVE_ID)}/open`,
        headers: DEVICE_B,
      });
      expect(opened.statusCode).toBe(200);
      expect(opened.json()).toMatchObject({
        saveId: COLOUR_SAVE_ID,
        slotNumber: 1,
        playerId: 'Sam',
        moveCount: 0,
        state: {
          cells: colourStateFromRows(POPPED_ROWS, { score: 10 }).cells,
          score: 10,
          tilesLeft: 98,
          difficulty: 'normal',
          randomState: 12345,
        },
      });
      expect(new SaveSlotsStore(server.database).findSave('colour-game', 1)?.lockedDeviceId).toBe(
        DEVICE_B['x-device-id'],
      );
    } finally {
      await server.close();
    }
  });

  it('routes_save-slot-routes_lists_a_broken_colour_save_beside_readable_summaries_and_deletes_only_it', async () => {
    const server = await startServerWithPlayers(3, ['Sam', 'Ana', 'Lee']);
    try {
      insertColourSave(server.database, {
        slotNumber: 1,
        playerId: 'Sam',
        state: colourStateFromRows(POPPED_ROWS, { score: 10 }),
        saveId: 'b23e4567-e89b-12d3-a456-426614174000',
      });
      const brokenSaveId = insertColourSave(server.database, {
        slotNumber: 2,
        playerId: 'Ana',
        saveId: 'c23e4567-e89b-12d3-a456-426614174000',
      });
      insertColourSave(server.database, {
        slotNumber: 3,
        playerId: 'Lee',
        saveId: 'd23e4567-e89b-12d3-a456-426614174000',
      });
      server.database
        .prepare('UPDATE save_slots SET state_json = ? WHERE save_id = ?')
        .run('{"unknownField":true}', brokenSaveId);

      const listed = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/slots',
      });
      expect(listed.statusCode).toBe(200);
      const slots = listed.json<{ slots: { save: unknown }[] }>().slots;
      expect(slots[0]?.save).toMatchObject({
        playerId: 'Sam',
        summary: { score: 10, category: 'normal', details: { tilesLeft: 98 } },
      });
      const broken = slots[1]?.save as {
        saveId: string;
        playerId: string;
        lastPlayedAt: string;
        broken: true;
      };
      expect(broken).toMatchObject({ saveId: brokenSaveId, playerId: 'Ana', broken: true });
      expect(typeof broken.lastPlayedAt).toBe('string');
      expect(slots[2]?.save).toMatchObject({
        playerId: 'Lee',
        summary: { score: 0, category: 'normal', details: { tilesLeft: 100 } },
      });

      const deleted = await server.app.inject({
        method: 'DELETE',
        url: colourSaveUrl(2, brokenSaveId),
      });
      expect(deleted.statusCode).toBe(204);
      const store = new SaveSlotsStore(server.database);
      expect(store.findSave('colour-game', 2)).toBeNull();
      expect(store.findSave('colour-game', 1)?.saveId).toBe('b23e4567-e89b-12d3-a456-426614174000');
      expect(store.findSave('colour-game', 3)?.saveId).toBe('d23e4567-e89b-12d3-a456-426614174000');
    } finally {
      await server.close();
    }
  });

  it('routes_save-slot-routes_opening_a_broken_colour_save_returns_broken_save_without_moving_the_lock', async () => {
    const server = await startServerWithPlayers(3, ['Sam']);
    try {
      const saveId = insertColourSave(server.database, {
        slotNumber: 1,
        playerId: 'Sam',
        saveId: 'e23e4567-e89b-12d3-a456-426614174000',
        lockedDeviceId: DEVICE_A['x-device-id'],
      });
      server.database
        .prepare('UPDATE save_slots SET state_json = ? WHERE save_id = ?')
        .run('{"unknownField":true}', saveId);

      const opened = await server.app.inject({
        method: 'POST',
        url: `${colourSaveUrl(1, saveId)}/open`,
        headers: DEVICE_B,
      });
      expect(opened.statusCode).toBe(500);
      expect(opened.json()).toMatchObject({ error: 'broken-save' });
      expect(new SaveSlotsStore(server.database).findSave('colour-game', 1)?.lockedDeviceId).toBe(
        DEVICE_A['x-device-id'],
      );
    } finally {
      await server.close();
    }
  });

  it('routes_save-slot-routes_reopening_a_popped_colour_save_on_another_device_keeps_its_values_and_moves_the_lock', async () => {
    const server = await startServerWithPlayers(3, ['Sam']);
    try {
      const state = colourStateFromRows(POPPED_ROWS, { score: 10 });
      const saveId = insertColourSave(server.database, {
        slotNumber: 1,
        playerId: 'Sam',
        state,
        saveId: 'f23e4567-e89b-12d3-a456-426614174000',
        lockedDeviceId: DEVICE_A['x-device-id'],
      });

      const opened = await server.app.inject({
        method: 'POST',
        url: `${colourSaveUrl(1, saveId)}/open`,
        headers: DEVICE_B,
      });
      expect(opened.statusCode).toBe(200);
      expect(opened.json()).toMatchObject({
        playerId: 'Sam',
        state: {
          cells: state.cells,
          score: 10,
          tilesLeft: 98,
          difficulty: 'normal',
        },
      });
      expect(new SaveSlotsStore(server.database).findSave('colour-game', 1)?.lockedDeviceId).toBe(
        DEVICE_B['x-device-id'],
      );
    } finally {
      await server.close();
    }
  });
});
