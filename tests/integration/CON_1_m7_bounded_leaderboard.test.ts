import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listHighScores, listPersonalBests } from '../../apps/web/src/api/game-server-api.js';
import { HighScoresStore } from '../../apps/server/src/database/high-scores-store.js';
import { MemoryStorage } from '../../apps/web/src/test-support/memory-storage.js';
import { insertResult, numberGameResult } from '../helpers/m2.js';
import { startHttpServer } from '../helpers/server.js';

const realFetch = globalThis.fetch.bind(globalThis);

beforeEach(() => {
  vi.stubGlobal('window', { localStorage: new MemoryStorage() });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('CON-1 Web App to Game Server M7 (SYS-8, SYS-9, SYS-30)', () => {
  it('CON_1_web_reads_a_bounded_leaderboard_and_the_full_readable_personal_bests_through_the_real_server', async () => {
    const server = await startHttpServer({ saveSlotsPerGame: 3 });
    vi.stubGlobal('fetch', (path: string, init?: RequestInit) =>
      realFetch(new URL(path, server.baseUrl), init),
    );
    try {
      const created = await realFetch(`${server.baseUrl}/api/players`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ playerId: 'Sam' }),
      });
      expect(created.status).toBe(201);

      for (let score = 0; score < 25; score += 1) {
        insertResult(server.database, {
          ...numberGameResult(
            'Sam',
            score,
            `2026-01-01T00:00:${String(score).padStart(2, '0')}.000Z`,
          ),
        });
      }
      new HighScoresStore(server.database).insertResult({
        gameId: 'number-game',
        playerIds: ['Sam'],
        score: 999,
        category: 'normal',
        detailsJson: JSON.stringify({ stage: 'six', difficulty: 'normal' }),
        detailsVersion: 2,
        finishedAt: '2026-01-04T00:00:00.000Z',
      });

      const leaderboard = await listHighScores('number-game', null);
      expect(leaderboard).toHaveLength(20);
      expect(leaderboard[0]).toMatchObject({ playerId: 'Sam', score: 24 });
      expect(leaderboard.at(-1)).toMatchObject({ score: 5 });

      insertResult(server.database, {
        ...numberGameResult('Sam', 10, '2026-01-02T00:00:00.000Z'),
        category: 'easy',
        details: { stage: 2, difficulty: 'easy' },
      });
      insertResult(server.database, {
        ...numberGameResult('Sam', 30, '2026-01-03T00:00:00.000Z'),
        category: 'hard',
        details: { stage: 8, difficulty: 'hard' },
      });
      const personalBests = await listPersonalBests('number-game', 'Sam');
      expect(personalBests.map((result) => [result.category, result.score])).toEqual([
        ['easy', 10],
        ['normal', 24],
        ['hard', 30],
      ]);
    } finally {
      await server.close();
    }
  });
});
