import { describe, expect, it } from 'vitest';
import { HighScoresStore } from '../../apps/server/src/database/high-scores-store.js';
import { startInMemoryServer } from '../helpers/server.js';
import { insertResult } from '../helpers/m2.js';

async function startServerWithResults() {
  const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
  for (const playerId of ['Sam', 'Ana', 'Lee']) {
    await server.app.inject({ method: 'POST', url: '/api/players', body: { playerId } });
  }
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
      insertResult(server.database, {
        gameId: 'block-game',
        playerId: 'Sam',
        score: 420,
        category: 'standard',
        details: { linesCleared: 17 },
        finishedAt: '2026-01-06T00:00:00.000Z',
      });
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
