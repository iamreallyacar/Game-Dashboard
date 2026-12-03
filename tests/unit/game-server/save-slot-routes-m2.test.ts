import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { HighScoresStore } from '../../../apps/server/src/database/high-scores-store.js';
import { openDatabase } from '../../../apps/server/src/database/open-database.js';
import { PlayersStore } from '../../../apps/server/src/database/players-store.js';
import { SaveSlotsStore } from '../../../apps/server/src/database/save-slots-store.js';
import { startInMemoryServer } from '../../helpers/server.js';
import {
  DEVICE_A,
  DEVICE_B,
  FIXED_PLAYED_AT,
  NUMBER_SAVE_ID,
  OLD_PLAYED_AT,
  insertResult,
  insertSave,
  numberGameResult,
  numberGameState,
} from '../../helpers/m2.js';

const tempFolders: string[] = [];

function makeTempFolder(): string {
  const folder = mkdtempSync(join(tmpdir(), 'game-dashboard-m2-'));
  tempFolders.push(folder);
  return folder;
}

afterEach(() => {
  for (const folder of tempFolders.splice(0)) {
    rmSync(folder, { recursive: true, force: true });
  }
});

async function startServerWithPlayers(saveSlotsPerGame = 10) {
  const server = await startInMemoryServer({ saveSlotsPerGame });
  for (const playerId of ['Sam', 'Ana']) {
    const created = await server.app.inject({
      method: 'POST',
      url: '/api/players',
      body: { playerId },
    });
    expect(created.statusCode).toBe(201);
  }
  return server;
}

function saveUrl(slotNumber: number, saveId: string): string {
  return `/api/games/number-game/slots/${String(slotNumber)}/saves/${saveId}`;
}

describe('routes/save-slot-routes M2 listing', () => {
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
        url: saveUrl(2, brokenSaveId),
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

describe('routes/save-slot-routes M2 start, open, delete, and persistence', () => {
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
        url: `${saveUrl(1, NUMBER_SAVE_ID)}/open`,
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
        stateVersion: 2,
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
        url: `${saveUrl(1, '123e4567-e89b-12d3-a456-426614174099')}/open`,
        headers: DEVICE_B,
      });
      expect(stale.statusCode).toBe(410);
      expect(stale.json()).toMatchObject({ error: 'save-gone' });
      const empty = await server.app.inject({
        method: 'POST',
        url: `${saveUrl(2, NUMBER_SAVE_ID)}/open`,
        headers: DEVICE_B,
      });
      expect(empty.statusCode).toBe(410);
      expect(empty.json()).toMatchObject({ error: 'save-gone' });
      expect(new SaveSlotsStore(server.database).findSave('number-game', 1)?.lockedDeviceId).toBe(
        DEVICE_A['x-device-id'],
      );

      const missingDevice = await server.app.inject({
        method: 'POST',
        url: `${saveUrl(1, NUMBER_SAVE_ID)}/open`,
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
        url: `${saveUrl(1, saveId)}/open`,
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
        url: saveUrl(1, NUMBER_SAVE_ID),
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
