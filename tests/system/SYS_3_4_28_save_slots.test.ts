import { describe, expect, it } from 'vitest';
import { SaveSlotsStore } from '../../apps/server/src/database/save-slots-store.js';
import { startInMemoryServer } from '../helpers/server.js';
import {
  DEVICE_A,
  DEVICE_B,
  FIXED_PLAYED_AT,
  NUMBER_SAVE_ID,
  OLD_PLAYED_AT,
  insertSave,
  numberGameState,
} from '../helpers/m2.js';

async function startServerWithPlayers(saveSlotsPerGame = 10) {
  const server = await startInMemoryServer({ saveSlotsPerGame });
  for (const playerId of ['Sam', 'Alex']) {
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

const STAGE_FOUR = numberGameState({ score: 1250, stage: 4, addNumbersLeft: 3 });

describe('SYS-3 Game page, save slots, and starting a game', () => {
  it('SYS_3_lists_used_and_empty_slots_and_starts_both_games_in_an_empty_slot', async () => {
    const server = await startServerWithPlayers(10);
    try {
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state: STAGE_FOUR,
        saveId: NUMBER_SAVE_ID,
        lastPlayedAt: FIXED_PLAYED_AT,
      });
      const listed = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/slots',
      });
      const slots = listed.json<{ slots: { slotNumber: number; save: unknown }[] }>().slots;
      expect(slots).toHaveLength(10);
      expect(slots[0]?.save).toMatchObject({
        playerId: 'Sam',
        summary: {
          score: 1250,
          category: 'normal',
          details: { stage: 4, difficulty: 'normal' },
        },
      });
      expect(slots[1]).toEqual({ slotNumber: 2, save: null });

      const startedNumber = await server.app.inject({
        method: 'POST',
        url: '/api/games/number-game/slots/2',
        headers: DEVICE_A,
        body: { playerId: 'Sam', options: { difficulty: 'easy' } },
      });
      expect(startedNumber.statusCode).toBe(201);
      expect(startedNumber.json()).toMatchObject({
        slotNumber: 2,
        playerId: 'Sam',
        moveCount: 0,
        state: { difficulty: 'easy', stage: 1, score: 0 },
      });

      const startedBlock = await server.app.inject({
        method: 'POST',
        url: '/api/games/block-game/slots/3',
        headers: DEVICE_A,
        body: { playerId: 'Sam', options: {} },
      });
      expect(startedBlock.statusCode).toBe(201);
      expect(startedBlock.json()).toMatchObject({ slotNumber: 3, playerId: 'Sam', moveCount: 0 });

      const startedAlex = await server.app.inject({
        method: 'POST',
        url: '/api/games/number-game/slots/4',
        headers: DEVICE_A,
        body: { playerId: 'Alex', options: { difficulty: 'hard' } },
      });
      expect(startedAlex.statusCode).toBe(201);
      expect(startedAlex.json()).toMatchObject({ playerId: 'Alex' });
    } finally {
      await server.close();
    }
  });

  it('SYS_3_refuses_to_start_in_a_slot_another_request_filled', async () => {
    const server = await startServerWithPlayers(3);
    try {
      await server.app.inject({
        method: 'POST',
        url: '/api/games/number-game/slots/1',
        headers: DEVICE_A,
        body: { playerId: 'Sam', options: { difficulty: 'easy' } },
      });
      const second = await server.app.inject({
        method: 'POST',
        url: '/api/games/number-game/slots/1',
        headers: DEVICE_B,
        body: { playerId: 'Alex', options: { difficulty: 'hard' } },
      });
      expect(second.statusCode).toBe(409);
      expect(second.json()).toMatchObject({ error: 'slot-in-use' });
      const listed = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/slots',
      });
      expect(
        listed.json<{ slots: { save: { playerId: string } | null }[] }>().slots[0]?.save,
      ).toMatchObject({ playerId: 'Sam' });
    } finally {
      await server.close();
    }
  });
});

describe('SYS-4 Continue a saved game on any device', () => {
  it('SYS_4_opens_the_same_board_score_and_uses_on_another_device_without_changing_the_player', async () => {
    const server = await startServerWithPlayers(3);
    try {
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state: STAGE_FOUR,
        saveId: NUMBER_SAVE_ID,
        lastPlayedAt: OLD_PLAYED_AT,
        lockedDeviceId: DEVICE_A['x-device-id'],
      });
      const opened = await server.app.inject({
        method: 'POST',
        url: `${saveUrl(1, NUMBER_SAVE_ID)}/open`,
        headers: DEVICE_B,
      });
      expect(opened.statusCode).toBe(200);
      expect(opened.json()).toMatchObject({
        playerId: 'Sam',
        lastPlayedAt: OLD_PLAYED_AT,
        moveCount: 0,
        state: { score: 1250, stage: 4, addNumbersLeft: 3, difficulty: 'normal' },
      });
      expect(opened.json<{ state: unknown }>().state).toEqual(STAGE_FOUR);
      expect(new SaveSlotsStore(server.database).findSave('number-game', 1)?.lockedDeviceId).toBe(
        DEVICE_B['x-device-id'],
      );
    } finally {
      await server.close();
    }
  });

  it('SYS_4_refuses_a_play_link_whose_save_no_longer_matches_the_slot', async () => {
    const server = await startServerWithPlayers(3);
    try {
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state: STAGE_FOUR,
        saveId: NUMBER_SAVE_ID,
      });
      const stale = await server.app.inject({
        method: 'POST',
        url: `${saveUrl(1, '123e4567-e89b-12d3-a456-426614174099')}/open`,
        headers: DEVICE_B,
      });
      expect(stale.statusCode).toBe(410);
      expect(stale.json()).toMatchObject({ error: 'save-gone' });
    } finally {
      await server.close();
    }
  });
});

describe('SYS-28 Slot and save routes', () => {
  it('SYS_28_lists_a_broken_save_and_deletes_only_it', async () => {
    const server = await startServerWithPlayers(3);
    try {
      const brokenSaveId = insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 2,
        playerId: 'Sam',
        state: numberGameState(),
        saveId: '123e4567-e89b-12d3-a456-426614174002',
      });
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Alex',
        state: numberGameState({ score: 30 }),
        saveId: '123e4567-e89b-12d3-a456-426614174001',
      });
      server.database
        .prepare('UPDATE save_slots SET state_json = ? WHERE save_id = ?')
        .run('{"broken":true}', brokenSaveId);

      const listed = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/slots',
      });
      const slots = listed.json<{ slots: { save: unknown }[] }>().slots;
      expect(slots[0]?.save).toMatchObject({ playerId: 'Alex', summary: { score: 30 } });
      expect(slots[1]?.save).toEqual({
        saveId: brokenSaveId,
        playerId: 'Sam',
        lastPlayedAt: OLD_PLAYED_AT,
        broken: true,
      });

      await server.app.inject({ method: 'DELETE', url: saveUrl(2, brokenSaveId) });
      const after = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/slots',
      });
      expect(after.json<{ slots: unknown[] }>().slots).toMatchObject([
        { slotNumber: 1, save: { playerId: 'Alex' } },
        { slotNumber: 2, save: null },
        { slotNumber: 3, save: null },
      ]);
    } finally {
      await server.close();
    }
  });

  it('SYS_28_opens_only_the_lock_requires_device_headers_and_refuses_an_oversized_slot', async () => {
    const server = await startServerWithPlayers(3);
    try {
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state: STAGE_FOUR,
        saveId: NUMBER_SAVE_ID,
        lockedDeviceId: DEVICE_A['x-device-id'],
        lastPlayedAt: OLD_PLAYED_AT,
      });
      const opened = await server.app.inject({
        method: 'POST',
        url: `${saveUrl(1, NUMBER_SAVE_ID)}/open`,
        headers: DEVICE_B,
      });
      expect(opened.json()).toMatchObject({ lastPlayedAt: OLD_PLAYED_AT, moveCount: 0 });
      expect(new SaveSlotsStore(server.database).findSave('number-game', 1)).toMatchObject({
        lockedDeviceId: DEVICE_B['x-device-id'],
        lastPlayedAt: OLD_PLAYED_AT,
      });

      for (const request of [
        {
          method: 'POST',
          url: '/api/games/number-game/slots/1',
          body: { playerId: 'Sam', options: { difficulty: 'easy' } },
        },
        { method: 'POST', url: `${saveUrl(1, NUMBER_SAVE_ID)}/open` },
      ] as const) {
        const response = await server.app.inject(request);
        expect(response.statusCode).toBe(400);
        expect(response.json()).toMatchObject({ error: 'invalid-request' });
      }

      const above = await server.app.inject({
        method: 'POST',
        url: '/api/games/number-game/slots/4',
        headers: DEVICE_A,
        body: { playerId: 'Sam', options: { difficulty: 'easy' } },
      });
      expect(above.statusCode).toBe(404);
      expect(above.json()).toMatchObject({ error: 'unknown-slot' });

      const deleted = await server.app.inject({
        method: 'DELETE',
        url: saveUrl(1, NUMBER_SAVE_ID),
      });
      expect(deleted.statusCode).toBe(204);
    } finally {
      await server.close();
    }
  });
});
