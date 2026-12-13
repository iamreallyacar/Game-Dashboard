import { describe, expect, it } from 'vitest';
import { HighScoresStore } from '../../apps/server/src/database/high-scores-store.js';
import { SaveSlotsStore } from '../../apps/server/src/database/save-slots-store.js';
import {
  blockGameResult,
  DEVICE_A,
  insertResult,
  insertSave,
  NUMBER_SAVE_ID,
  numberGameResult,
  numberGameState,
} from '../helpers/game-fixtures.js';
import { startInMemoryServer } from '../helpers/server.js';

async function startServerWithPlayers(players: readonly string[] = ['Sam', 'Ana']) {
  const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
  for (const playerId of players) {
    await server.app.inject({ method: 'POST', url: '/api/players', body: { playerId } });
  }
  return server;
}

async function startServerWithResults() {
  const server = await startServerWithPlayers(['Sam', 'Ana', 'Lee']);
  insertResult(server.database, {
    gameId: 'number-game',
    playerId: 'Sam',
    score: 30,
    category: 'normal',
    details: { stage: 6, difficulty: 'normal' },
    finishedAt: '2026-01-01T00:00:00.000Z',
  });
  insertResult(server.database, {
    gameId: 'number-game',
    playerId: 'Ana',
    score: 30,
    category: 'normal',
    details: { stage: 5, difficulty: 'normal' },
    finishedAt: '2026-01-02T00:00:00.000Z',
  });
  insertResult(server.database, {
    gameId: 'number-game',
    playerId: 'Lee',
    score: 50,
    category: 'hard',
    details: { stage: 8, difficulty: 'hard' },
    finishedAt: '2026-01-03T00:00:00.000Z',
  });
  insertResult(server.database, {
    gameId: 'number-game',
    playerId: 'Sam',
    score: 10,
    category: 'easy',
    details: { stage: 2, difficulty: 'easy' },
    finishedAt: '2026-01-04T00:00:00.000Z',
  });
  insertResult(server.database, {
    gameId: 'number-game',
    playerId: 'Sam',
    score: 20,
    category: 'normal',
    details: { stage: 4, difficulty: 'normal' },
    finishedAt: '2026-01-05T00:00:00.000Z',
  });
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
        stateVersion: 4,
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

describe('SYS-8, SYS-9, SYS-30 Bounded readable high scores', () => {
  it('SYS_8_SYS_9_SYS_30_the_leaderboard_returns_the_limit_of_readable_results_in_score_order_without_unreadable_rows', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      const created = await server.app.inject({
        method: 'POST',
        url: '/api/players',
        body: { playerId: 'Sam' },
      });
      expect(created.statusCode).toBe(201);

      for (let score = 0; score < 25; score += 1) {
        insertResult(server.database, {
          ...numberGameResult(
            'Sam',
            score,
            `2026-01-01T00:00:${String(score).padStart(2, '0')}.000Z`,
          ),
        });
      }
      insertResult(server.database, {
        ...numberGameResult('Sam', 40, '2026-01-02T00:00:00.000Z'),
        category: 'easy',
        details: { stage: 3, difficulty: 'easy' },
      });
      new HighScoresStore(server.database).insertResult({
        gameId: 'number-game',
        playerIds: ['Sam'],
        score: 999,
        category: 'normal',
        detailsJson: JSON.stringify({ stage: 'six', difficulty: 'normal' }),
        detailsVersion: 2,
        finishedAt: '2026-01-03T00:00:00.000Z',
      });

      const limited = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/high-scores?category=normal&limit=3',
      });
      expect(limited.statusCode).toBe(200);
      expect(
        limited
          .json<{ highScores: { score: number }[] }>()
          .highScores.map((result) => result.score),
      ).toEqual([24, 23, 22]);

      const byCategory = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/high-scores?category=easy',
      });
      expect(
        byCategory
          .json<{ highScores: { score: number; category: string }[] }>()
          .highScores.map((result) => [result.category, result.score]),
      ).toEqual([['easy', 40]]);
    } finally {
      await server.close();
    }
  });
});

describe('SYS-9 Compare results on leaderboards and personal bests', () => {
  it('SYS_9_orders_results_best_first_filters_category_and_names_one_player', async () => {
    const server = await startServerWithResults();
    try {
      const all = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/high-scores',
      });
      expect(
        all
          .json<{ highScores: { playerId: string; score: number }[] }>()
          .highScores.map((result) => [result.playerId, result.score]),
      ).toEqual([
        ['Lee', 50],
        ['Sam', 30],
        ['Ana', 30],
        ['Sam', 20],
        ['Sam', 10],
      ]);

      const hard = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/high-scores?category=hard',
      });
      expect(hard.json()).toMatchObject({
        highScores: [
          {
            playerId: 'Lee',
            score: 50,
            category: 'hard',
            details: { stage: 8, difficulty: 'hard' },
          },
        ],
      });
    } finally {
      await server.close();
    }
  });

  it('SYS_9_returns_each_players_best_readable_result_per_category_in_category_order', async () => {
    const server = await startServerWithResults();
    try {
      const bests = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/personal-bests/Sam',
      });
      expect(
        bests
          .json<{ personalBests: { category: string; score: number; playerId: string }[] }>()
          .personalBests.map((result) => [result.category, result.score, result.playerId]),
      ).toEqual([
        ['easy', 10, 'Sam'],
        ['normal', 30, 'Sam'],
      ]);
    } finally {
      await server.close();
    }
  });

  it('SYS_9_shows_block_results_in_the_single_standard_category', async () => {
    const server = await startServerWithResults();
    try {
      insertResult(server.database, blockGameResult('Sam', 420, 17, '2026-01-06T00:00:00.000Z'));
      const response = await server.app.inject({
        method: 'GET',
        url: '/api/games/block-game/high-scores',
      });
      expect(response.json()).toMatchObject({
        highScores: [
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

describe('SYS-30 High score and personal best routes', () => {
  it('SYS_30_uses_the_default_limit_and_rejects_unknown_category_or_player_and_bad_limits', async () => {
    const server = await startServerWithResults();
    try {
      for (let index = 0; index < 25; index += 1) {
        insertResult(server.database, {
          gameId: 'number-game',
          playerId: 'Sam',
          score: index,
          category: 'normal',
          details: { stage: 1, difficulty: 'normal' },
          finishedAt: `2026-02-01T00:00:${String(index).padStart(2, '0')}.000Z`,
        });
      }
      const defaulted = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/high-scores',
      });
      expect(defaulted.json<{ highScores: unknown[] }>().highScores).toHaveLength(20);
      for (const [url, status, error] of [
        ['/api/games/number-game/high-scores?category=extreme', 400, 'unknown-category'],
        ['/api/games/number-game/high-scores?limit=0', 400, 'invalid-request'],
        ['/api/games/number-game/high-scores?limit=101', 400, 'invalid-request'],
        ['/api/games/number-game/personal-bests/Nobody', 404, 'unknown-player'],
        ['/api/games/unknown-game/high-scores', 404, 'unknown-game'],
      ] as const) {
        const response = await server.app.inject({ method: 'GET', url });
        expect(response.statusCode, url).toBe(status);
        expect(response.json()).toMatchObject({ error });
      }
    } finally {
      await server.close();
    }
  });

  it('SYS_30_returns_a_legacy_multi_player_result_with_its_first_stored_player', async () => {
    const server = await startServerWithResults();
    try {
      new HighScoresStore(server.database).insertResult({
        gameId: 'number-game',
        playerIds: ['Lee', 'Sam'],
        score: 900,
        category: 'hard',
        detailsJson: JSON.stringify({ stage: 9, difficulty: 'hard' }),
        detailsVersion: 2,
        finishedAt: '2026-03-01T00:00:00.000Z',
      });
      const top = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/high-scores?category=hard&limit=1',
      });
      expect(top.json()).toEqual({
        highScores: [
          {
            playerId: 'Lee',
            score: 900,
            category: 'hard',
            details: { stage: 9, difficulty: 'hard' },
            finishedAt: '2026-03-01T00:00:00.000Z',
          },
        ],
      });
      const sam = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/personal-bests/Sam',
      });
      expect(
        sam
          .json<{ personalBests: { score: number }[] }>()
          .personalBests.map((result) => result.score),
      ).not.toContain(900);
    } finally {
      await server.close();
    }
  });
});
