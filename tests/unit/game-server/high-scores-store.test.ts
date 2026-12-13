import { describe, expect, it } from 'vitest';
import {
  HighScoresStore,
  type StoredGameResult,
} from '../../../apps/server/src/database/high-scores-store.js';
import { openInMemoryDatabase } from '../../../apps/server/src/database/open-database.js';
import { PlayersStore } from '../../../apps/server/src/database/players-store.js';

function setUp() {
  const database = openInMemoryDatabase();
  const players = new PlayersStore(database);
  for (const playerId of ['Sam', 'Ana', 'Lee']) {
    players.createPlayer(playerId, '2026-01-01T00:00:00.000Z');
  }
  return { database, store: new HighScoresStore(database) };
}

function result(overrides: Partial<StoredGameResult> = {}): StoredGameResult {
  return {
    gameId: 'number-game',
    playerIds: ['Sam'],
    score: 10,
    category: 'normal',
    detailsJson: '{"stage":1,"difficulty":"normal"}',
    detailsVersion: 2,
    finishedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('database/high-scores-store', () => {
  it('database_high-scores-store_inserts_one_result_with_its_player_rows_and_reads_it_back', () => {
    const { store } = setUp();
    store.insertResult(result({ playerIds: ['Sam'], score: 840 }));
    expect(store.listTopResults('number-game', null)).toEqual([
      expect.objectContaining({ playerIds: ['Sam'], score: 840, category: 'normal' }),
    ]);
    store.insertResult(result({ gameId: 'block-game', score: 999, category: 'standard' }));
    expect(store.listTopResults('number-game', null).map((entry) => entry.score)).toEqual([840]);
    expect(store.listTopResults('block-game', null).map((entry) => entry.score)).toEqual([999]);
  });

  it('database_high-scores-store_orders_by_score_then_earlier_finish', () => {
    const { store } = setUp();
    store.insertResult(result({ score: 5, finishedAt: '2026-01-01T00:00:00.000Z' }));
    store.insertResult(result({ score: 9, finishedAt: '2026-01-03T00:00:00.000Z' }));
    store.insertResult(result({ score: 9, finishedAt: '2026-01-02T00:00:00.000Z' }));
    expect(
      store.listTopResults('number-game', null).map((entry) => [entry.score, entry.finishedAt]),
    ).toEqual([
      [9, '2026-01-02T00:00:00.000Z'],
      [9, '2026-01-03T00:00:00.000Z'],
      [5, '2026-01-01T00:00:00.000Z'],
    ]);
  });

  it('database_high-scores-store_returns_a_players_result_only_when_they_are_first', () => {
    const { store } = setUp();
    store.insertResult(result({ playerIds: ['Sam', 'Ana'], score: 900 }));
    store.insertResult(result({ playerIds: ['Ana', 'Sam'], score: 800 }));
    store.insertResult(result({ playerIds: ['Sam'], score: 700 }));

    expect(store.listPlayerResults('number-game', 'Sam').map((entry) => entry.score)).toEqual([
      900, 700,
    ]);
    expect(store.listPlayerResults('number-game', 'Ana').map((entry) => entry.score)).toEqual([
      800,
    ]);
  });

  it('database_high-scores-store_rolls_back_when_a_player_row_cannot_be_written', () => {
    const { database, store } = setUp();
    expect(() => {
      store.insertResult(result({ playerIds: ['Sam', 'Nobody'] }));
    }).toThrow();
    expect(store.listTopResults('number-game', null)).toEqual([]);

    database.exec('BEGIN');
    store.insertResult(result({ score: 500 }));
    database.exec('ROLLBACK');
    expect(store.listTopResults('number-game', null)).toEqual([]);
  });

  it('database_high-scores-store_refuses_a_result_with_no_players', () => {
    const { store } = setUp();
    expect(() => {
      store.insertResult(result({ playerIds: [] }));
    }).toThrow(RangeError);
  });

  it('database_high-scores-store_iterateTopResults_yields_score_order_and_skips_orphan_rows', () => {
    const { database, store } = setUp();
    store.insertResult(
      result({ playerIds: ['Sam'], score: 50, finishedAt: '2026-01-01T00:00:00.000Z' }),
    );
    store.insertResult(
      result({ playerIds: ['Ana'], score: 50, finishedAt: '2026-01-02T00:00:00.000Z' }),
    );
    store.insertResult(
      result({
        playerIds: ['Lee'],
        score: 40,
        category: 'hard',
        detailsJson: JSON.stringify({ stage: 4, difficulty: 'hard' }),
        finishedAt: '2026-01-03T00:00:00.000Z',
      }),
    );
    store.insertResult(
      result({ playerIds: ['Sam', 'Ana'], score: 60, finishedAt: '2026-01-04T00:00:00.000Z' }),
    );
    store.insertResult(
      result({ playerIds: ['Lee'], score: 70, finishedAt: '2026-01-05T00:00:00.000Z' }),
    );
    database
      .prepare(
        'DELETE FROM high_score_players WHERE high_score_id = (SELECT high_score_id FROM high_scores WHERE score = 70)',
      )
      .run();

    expect(
      [...store.iterateTopResults('number-game', null)].map((entry) => [
        entry.score,
        entry.playerIds,
      ]),
    ).toEqual([
      [60, ['Sam']],
      [50, ['Sam']],
      [50, ['Ana']],
      [40, ['Lee']],
    ]);
    expect([...store.iterateTopResults('number-game', 'hard')].map((entry) => entry.score)).toEqual(
      [40],
    );
  });
});
