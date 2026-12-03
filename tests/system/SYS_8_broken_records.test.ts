import { describe, expect, it } from 'vitest';
import { HighScoresStore } from '../../apps/server/src/database/high-scores-store.js';
import { SaveSlotsStore } from '../../apps/server/src/database/save-slots-store.js';
import { startInMemoryServer } from '../helpers/server.js';
import {
  DEVICE_A,
  NUMBER_SAVE_ID,
  insertResult,
  insertSave,
  numberGameResult,
  numberGameState,
} from '../helpers/m2.js';

async function startServerWithPlayers() {
  const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
  for (const playerId of ['Sam', 'Ana']) {
    await server.app.inject({ method: 'POST', url: '/api/players', body: { playerId } });
  }
  return server;
}

function saveUrl(slotNumber: number, saveId: string): string {
  return `/api/games/number-game/slots/${String(slotNumber)}/saves/${saveId}`;
}

describe('SYS-8 Show broken saves and unreadable scores without hiding the rest', () => {
  it('SYS_8_shows_a_broken_save_beside_readable_saves_and_deletes_only_it', async () => {
    const server = await startServerWithPlayers();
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
        playerId: 'Ana',
        state: numberGameState({ score: 30, stage: 2 }),
        saveId: NUMBER_SAVE_ID,
      });
      server.database
        .prepare('UPDATE save_slots SET state_json = ? WHERE save_id = ?')
        .run('{"not":"a number game"}', brokenSaveId);

      const listed = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/slots',
      });
      const slots = listed.json<{ slots: { save: unknown }[] }>().slots;
      expect(slots[0]?.save).toMatchObject({
        playerId: 'Ana',
        summary: { score: 30, details: { stage: 2, difficulty: 'normal' } },
      });
      const brokenSlot = slots[1]?.save as {
        saveId: string;
        playerId: string;
        lastPlayedAt: string;
        broken: true;
      };
      expect(brokenSlot).toMatchObject({
        saveId: brokenSaveId,
        playerId: 'Sam',
        broken: true,
      });
      expect(typeof brokenSlot.lastPlayedAt).toBe('string');

      const deleteBroken = await server.app.inject({
        method: 'DELETE',
        url: saveUrl(2, brokenSaveId),
      });
      expect(deleteBroken.statusCode).toBe(204);
      expect(new SaveSlotsStore(server.database).findSave('number-game', 1)).not.toBeNull();
    } finally {
      await server.close();
    }
  });

  it('SYS_8_refuses_to_open_or_move_a_broken_save_and_still_deletes_it', async () => {
    const server = await startServerWithPlayers();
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
        headers: DEVICE_A,
      });
      expect(opened.statusCode).toBe(500);
      expect(opened.json()).toMatchObject({ error: 'broken-save' });
      expect(new SaveSlotsStore(server.database).findSave('number-game', 1)?.lockedDeviceId).toBe(
        DEVICE_A['x-device-id'],
      );

      const moved = await server.app.inject({
        method: 'POST',
        url: `${saveUrl(1, saveId)}/moves`,
        headers: DEVICE_A,
        body: { move: { type: 'hint' }, moveNumber: 0 },
      });
      expect(moved.statusCode).toBe(500);
      expect(moved.json()).toMatchObject({ error: 'broken-save' });

      const deleted = await server.app.inject({ method: 'DELETE', url: saveUrl(1, saveId) });
      expect(deleted.statusCode).toBe(204);
    } finally {
      await server.close();
    }
  });

  it('SYS_8_omits_unreadable_high_scores_before_the_limit_and_keeps_readable_order', async () => {
    const server = await startServerWithPlayers();
    try {
      insertResult(server.database, numberGameResult('Sam', 30, '2026-01-01T00:00:00.000Z'));
      insertResult(server.database, numberGameResult('Ana', 20, '2026-01-02T00:00:00.000Z'));
      insertResult(server.database, numberGameResult('Sam', 10, '2026-01-03T00:00:00.000Z'));
      const store = new HighScoresStore(server.database);
      store.insertResult({
        gameId: 'number-game',
        playerIds: ['Sam'],
        score: 25,
        category: 'normal',
        detailsJson: JSON.stringify({ stage: 'six', difficulty: 'normal' }),
        detailsVersion: 2,
        finishedAt: '2026-01-04T00:00:00.000Z',
      });
      store.insertResult({
        gameId: 'number-game',
        playerIds: ['Sam'],
        score: 27,
        category: 'normal',
        detailsJson: JSON.stringify({ stage: 6, difficulty: 'normal', extra: true }),
        detailsVersion: 2,
        finishedAt: '2026-01-05T00:00:00.000Z',
      });

      const response = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/high-scores?limit=2',
      });
      expect(response.statusCode).toBe(200);
      expect(
        response
          .json<{ highScores: { score: number }[] }>()
          .highScores.map((result) => result.score),
      ).toEqual([30, 20]);
      const bests = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/personal-bests/Sam',
      });
      expect(
        bests
          .json<{ personalBests: { score: number; category: string }[] }>()
          .personalBests.map((result) => [result.category, result.score]),
      ).toEqual([['normal', 30]]);
    } finally {
      await server.close();
    }
  });

  it('SYS_8_upgrades_older_states_and_treats_newer_ones_as_broken', async () => {
    const server = await startServerWithPlayers();
    try {
      const olderState = { ...numberGameState({ score: 20 }), width: 10 };
      const olderSaveId = insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state: olderState,
        saveId: NUMBER_SAVE_ID,
        stateVersion: 1,
      });
      const opened = await server.app.inject({
        method: 'POST',
        url: `${saveUrl(1, olderSaveId)}/open`,
        headers: DEVICE_A,
      });
      expect(opened.statusCode).toBe(200);
      expect(opened.json()).toMatchObject({ state: { score: 20 } });

      const newerSaveId = insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 2,
        playerId: 'Sam',
        state: numberGameState(),
        saveId: '123e4567-e89b-12d3-a456-426614174002',
        stateVersion: 3,
      });
      const newer = await server.app.inject({
        method: 'POST',
        url: `${saveUrl(2, newerSaveId)}/open`,
        headers: DEVICE_A,
      });
      expect(newer.statusCode).toBe(500);
      expect(newer.json()).toMatchObject({ error: 'broken-save' });
    } finally {
      await server.close();
    }
  });

  it('SYS_8_upgrades_older_high_score_details_and_omits_newer_ones', async () => {
    const server = await startServerWithPlayers();
    try {
      const store = new HighScoresStore(server.database);
      store.insertResult({
        gameId: 'number-game',
        playerIds: ['Sam'],
        score: 840,
        category: 'normal',
        detailsJson: JSON.stringify({ width: 10, stage: 6, difficulty: 'normal' }),
        detailsVersion: 1,
        finishedAt: '2026-01-01T00:00:00.000Z',
      });
      store.insertResult({
        gameId: 'number-game',
        playerIds: ['Sam'],
        score: 900,
        category: 'normal',
        detailsJson: JSON.stringify({ stage: 8, difficulty: 'normal' }),
        detailsVersion: 3,
        finishedAt: '2026-01-02T00:00:00.000Z',
      });
      const response = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/high-scores',
      });
      expect(response.statusCode).toBe(200);
      expect(
        response.json<{ highScores: { playerId: string; score: number; details: unknown }[] }>()
          .highScores,
      ).toEqual([
        {
          playerId: 'Sam',
          score: 840,
          category: 'normal',
          details: { stage: 6, difficulty: 'normal' },
          finishedAt: '2026-01-01T00:00:00.000Z',
        },
      ]);
    } finally {
      await server.close();
    }
  });
});
