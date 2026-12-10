import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import Fastify from 'fastify';
import type { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import {
  HighScoresStore,
  type StoredGameResult,
} from '../../../apps/server/src/database/high-scores-store.js';
import { openInMemoryDatabase } from '../../../apps/server/src/database/open-database.js';
import { PlayersStore } from '../../../apps/server/src/database/players-store.js';
import { createGameRegistry } from '../../../apps/server/src/games/create-game-registry.js';
import { registerErrorHandler } from '../../../apps/server/src/http-error.js';
import { registerHighScoreRoutes } from '../../../apps/server/src/routes/high-score-routes.js';
import type { TypedFastify } from '../../../apps/server/src/typed-fastify.js';

function storedResult(overrides: Partial<StoredGameResult> = {}): StoredGameResult {
  return {
    gameId: 'number-game',
    playerIds: ['Sam'],
    score: 10,
    category: 'normal',
    detailsJson: JSON.stringify({ stage: 6, difficulty: 'normal' }),
    detailsVersion: 2,
    finishedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function setUpStore() {
  const database = openInMemoryDatabase();
  const players = new PlayersStore(database);
  for (const playerId of ['Sam', 'Ana', 'Lee']) {
    players.createPlayer(playerId, '2026-01-01T00:00:00.000Z');
  }
  return { database, store: new HighScoresStore(database) };
}

describe('database/high-scores-store M7 (SYS-8, SYS-30)', () => {
  it('database_high-scores-store_iterateTopResults_yields_score_order_with_the_first_player_and_skips_an_orphan_result', () => {
    const { database, store } = setUpStore();
    store.insertResult(
      storedResult({ playerIds: ['Sam'], score: 50, finishedAt: '2026-01-01T00:00:00.000Z' }),
    );
    store.insertResult(
      storedResult({ playerIds: ['Ana'], score: 50, finishedAt: '2026-01-02T00:00:00.000Z' }),
    );
    store.insertResult(
      storedResult({
        playerIds: ['Lee'],
        score: 40,
        category: 'hard',
        detailsJson: JSON.stringify({ stage: 4, difficulty: 'hard' }),
        finishedAt: '2026-01-03T00:00:00.000Z',
      }),
    );
    store.insertResult(
      storedResult({
        playerIds: ['Sam', 'Ana'],
        score: 60,
        finishedAt: '2026-01-04T00:00:00.000Z',
      }),
    );
    store.insertResult(
      storedResult({ playerIds: ['Lee'], score: 70, finishedAt: '2026-01-05T00:00:00.000Z' }),
    );
    database
      .prepare(
        'DELETE FROM high_score_players WHERE high_score_id = (SELECT high_score_id FROM high_scores WHERE score = 70)',
      )
      .run();

    const all = [...store.iterateTopResults('number-game', null)];
    expect(all.map((result) => [result.score, result.playerIds])).toEqual([
      [60, ['Sam']],
      [50, ['Sam']],
      [50, ['Ana']],
      [40, ['Lee']],
    ]);

    const hard = [...store.iterateTopResults('number-game', 'hard')];
    expect(hard.map((result) => result.score)).toEqual([40]);
  });

  it('database_high-scores-store_iterateTopResults_reads_lazily_so_stopping_after_one_result_does_not_read_the_rest', () => {
    const pulls: number[] = [];
    const rows = [1, 2, 3].map((position) => ({
      high_score_id: position,
      game_id: 'number-game',
      score: 100 - position,
      category: 'normal',
      details_json: JSON.stringify({ stage: 1, difficulty: 'normal' }),
      details_version: 2,
      finished_at: '2026-01-01T00:00:00.000Z',
      player_id: 'Sam',
    }));
    const database = {
      prepare: () => ({
        iterate: function* () {
          for (const [index, row] of rows.entries()) {
            pulls.push(index + 1);
            yield row;
          }
        },
      }),
    } as unknown as DatabaseSync;
    const store = new HighScoresStore(database);

    const iterator = store.iterateTopResults('number-game', null);
    expect(pulls).toEqual([]);
    expect(iterator.next()).toMatchObject({
      done: false,
      value: { score: 99, playerIds: ['Sam'] },
    });
    expect(pulls).toEqual([1]);
    iterator.return?.(undefined);
  });
});

class FakeLeaderboardStore {
  pulls = 0;
  playerReads = 0;

  constructor(
    readonly results: readonly StoredGameResult[],
    readonly playerResults: readonly StoredGameResult[],
  ) {}

  /* eslint-disable @typescript-eslint/no-unused-vars -- the fake keeps the store signature */
  *iterateTopResults(
    _gameId: string,
    _category: string | null,
  ): IterableIterator<StoredGameResult> {
    for (const result of this.results) {
      this.pulls += 1;
      yield result;
    }
  }

  listTopResults(): never {
    throw new Error('The leaderboard route must stream through iterateTopResults');
  }

  listPlayerResults(): readonly StoredGameResult[] {
    this.playerReads += 1;
    return this.playerResults;
  }
}

async function startFakeLeaderboardServer(
  store: FakeLeaderboardStore,
): Promise<{ readonly app: TypedFastify; readonly database: DatabaseSync }> {
  const database = openInMemoryDatabase();
  const players = new PlayersStore(database);
  players.createPlayer('Sam', '2026-01-01T00:00:00.000Z');
  const app = Fastify().withTypeProvider<TypeBoxTypeProvider>();
  registerErrorHandler(app);
  registerHighScoreRoutes(app, {
    games: createGameRegistry(),
    players,
    highScores: store as unknown as HighScoresStore,
  });
  await app.ready();
  return { app, database };
}

describe('routes/high-score-routes M7 (SYS-8, SYS-9, SYS-30)', () => {
  it('routes_high-score-routes_stops_reading_stored_results_once_the_limit_of_readable_results_is_collected', async () => {
    const unreadable = storedResult({
      score: 100,
      detailsJson: JSON.stringify({ stage: 'six', difficulty: 'normal' }),
    });
    const store = new FakeLeaderboardStore(
      [
        unreadable,
        storedResult({ score: 90, finishedAt: '2026-01-02T00:00:00.000Z' }),
        storedResult({ score: 80, finishedAt: '2026-01-03T00:00:00.000Z' }),
        storedResult({ score: 70, finishedAt: '2026-01-04T00:00:00.000Z' }),
      ],
      [],
    );
    const { app, database } = await startFakeLeaderboardServer(store);
    try {
      const response = await app.inject({
        method: 'GET',
        url: '/api/games/number-game/high-scores?limit=2',
      });
      expect(response.statusCode).toBe(200);
      expect(
        response
          .json<{ highScores: { score: number }[] }>()
          .highScores.map((result) => result.score),
      ).toEqual([90, 80]);
      expect(store.pulls).toBe(3);
    } finally {
      await app.close();
      database.close();
    }
  });

  it('routes_high-score-routes_keeps_the_full_readable_personal_best_read_for_a_player_while_the_leaderboard_stays_bounded', async () => {
    const store = new FakeLeaderboardStore(
      [storedResult({ score: 90 })],
      [
        storedResult({ score: 90, category: 'normal' }),
        storedResult({ score: 80, category: 'normal' }),
        storedResult({ score: 10, category: 'easy' }),
        storedResult({
          score: 999,
          category: 'normal',
          detailsJson: JSON.stringify({ stage: 'six', difficulty: 'normal' }),
        }),
      ],
    );
    const { app, database } = await startFakeLeaderboardServer(store);
    try {
      const personal = await app.inject({
        method: 'GET',
        url: '/api/games/number-game/personal-bests/Sam',
      });
      expect(personal.statusCode).toBe(200);
      expect(
        personal
          .json<{ personalBests: { category: string; score: number }[] }>()
          .personalBests.map((result) => [result.category, result.score]),
      ).toEqual([
        ['easy', 10],
        ['normal', 90],
      ]);
      expect(store.playerReads).toBe(1);
      expect(store.pulls).toBe(0);

      const leaderboard = await app.inject({
        method: 'GET',
        url: '/api/games/number-game/high-scores?limit=1',
      });
      expect(leaderboard.statusCode).toBe(200);
      expect(store.pulls).toBe(1);
    } finally {
      await app.close();
      database.close();
    }
  });
});
