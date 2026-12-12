import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listHighScores, listPersonalBests } from '../../apps/web/src/api/game-server-api.js';
import { HighScoresStore } from '../../apps/server/src/database/high-scores-store.js';
import { MemoryStorage } from '../../apps/web/src/test-support/memory-storage.js';
import { startHttpServer } from '../helpers/server.js';

const realFetch = globalThis.fetch.bind(globalThis);

function insertResult(
  database: DatabaseSync,
  score: number,
  category: 'easy' | 'normal' | 'hard',
  tilesLeft: number,
  finishedAt: string,
  options: { readonly extraField?: boolean; readonly detailsVersion?: number } = {},
): void {
  new HighScoresStore(database).insertResult({
    gameId: 'colour-game',
    playerIds: ['Sam'],
    score,
    category,
    detailsJson: JSON.stringify(
      options.extraField === true ? { tilesLeft, extra: true } : { tilesLeft },
    ),
    detailsVersion: options.detailsVersion ?? 1,
    finishedAt,
  });
}

beforeEach(() => {
  vi.stubGlobal('window', { localStorage: new MemoryStorage() });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('CON-1 Web App to Game Server M11', () => {
  it('CON_1_reads_colour_leaderboards_and_personal_bests_through_the_real_server', async () => {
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

      insertResult(server.database, 1200, 'easy', 37, '2026-01-01T00:00:00.000Z');
      insertResult(server.database, 2860, 'normal', 4, '2026-01-02T00:00:00.000Z');
      insertResult(server.database, 5000, 'hard', 0, '2026-01-03T00:00:00.000Z');
      insertResult(server.database, 9000, 'hard', 0, '2026-01-04T00:00:00.000Z', {
        extraField: true,
      });

      const leaderboard = await listHighScores('colour-game', null);
      expect(leaderboard.map((result) => [result.category, result.score])).toEqual([
        ['hard', 5000],
        ['normal', 2860],
        ['easy', 1200],
      ]);
      expect(leaderboard[0]?.details).toEqual({ tilesLeft: 0 });

      const hard = await listHighScores('colour-game', 'hard');
      expect(hard.map((result) => result.score)).toEqual([5000]);

      const bests = await listPersonalBests('colour-game', 'Sam');
      expect(bests.map((result) => [result.category, result.score])).toEqual([
        ['easy', 1200],
        ['normal', 2860],
        ['hard', 5000],
      ]);
    } finally {
      await server.close();
    }
  });
});
