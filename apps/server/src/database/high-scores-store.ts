import type { DatabaseSync, SQLOutputValue } from 'node:sqlite';
import { readIntegerColumn, readTextColumn } from './row-values.js';

export interface StoredGameResult {
  readonly gameId: string;
  readonly playerIds: readonly string[];
  readonly score: number;
  readonly category: string;
  readonly detailsJson: string;
  readonly detailsVersion: number;
  readonly finishedAt: string;
}

function toGameResult(
  row: Record<string, SQLOutputValue>,
  playerIds: readonly string[],
): StoredGameResult {
  return {
    gameId: readTextColumn(row, 'game_id'),
    playerIds,
    score: readIntegerColumn(row, 'score'),
    category: readTextColumn(row, 'category'),
    detailsJson: readTextColumn(row, 'details_json'),
    detailsVersion: readIntegerColumn(row, 'details_version'),
    finishedAt: readTextColumn(row, 'finished_at'),
  };
}

export class HighScoresStore {
  constructor(private readonly database: DatabaseSync) {}

  insertResult(result: StoredGameResult): void {
    if (result.playerIds.length === 0) {
      throw new RangeError('A result needs at least one player');
    }
    this.database.exec('SAVEPOINT insert_result');
    try {
      const inserted = this.database
        .prepare(
          `INSERT INTO high_scores
             (game_id, score, category, details_json, details_version, finished_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .run(
          result.gameId,
          result.score,
          result.category,
          result.detailsJson,
          result.detailsVersion,
          result.finishedAt,
        );
      const insertPlayer = this.database.prepare(
        'INSERT INTO high_score_players (high_score_id, player_id, position) VALUES (?, ?, ?)',
      );
      for (const [position, playerId] of result.playerIds.entries()) {
        insertPlayer.run(inserted.lastInsertRowid, playerId, position);
      }
      this.database.exec('RELEASE insert_result');
    } catch (error) {
      this.database.exec('ROLLBACK TO insert_result');
      this.database.exec('RELEASE insert_result');
      throw error;
    }
  }

  listTopResults(
    gameId: string,
    category: string | null,
    limit = Number.MAX_SAFE_INTEGER,
  ): StoredGameResult[] {
    const rows = this.database
      .prepare(
        `SELECT * FROM high_scores
         WHERE game_id = ? AND (? IS NULL OR category = ?)
         ORDER BY score DESC, finished_at ASC, high_score_id ASC
         LIMIT ?`,
      )
      .all(gameId, category, category, limit);
    return this.attachPlayers(rows);
  }

  *iterateTopResults(gameId: string, category: string | null): IterableIterator<StoredGameResult> {
    const rows = this.database
      .prepare(
        `SELECT high_scores.*, high_score_players.player_id AS player_id
         FROM high_scores
         JOIN high_score_players
           ON high_score_players.high_score_id = high_scores.high_score_id
          AND high_score_players.position = 0
         WHERE high_scores.game_id = ? AND (? IS NULL OR high_scores.category = ?)
         ORDER BY high_scores.score DESC, high_scores.finished_at ASC, high_scores.high_score_id ASC`,
      )
      .iterate(gameId, category, category);
    try {
      for (const row of rows) {
        yield toGameResult(row, [readTextColumn(row, 'player_id')]);
      }
    } finally {
      rows.return?.();
    }
  }

  listPlayerResults(gameId: string, playerId: string): StoredGameResult[] {
    const rows = this.database
      .prepare(
        `SELECT high_scores.*, high_score_players.player_id AS player_id
         FROM high_scores
         JOIN high_score_players
           ON high_score_players.high_score_id = high_scores.high_score_id
          AND high_score_players.position = 0
         WHERE high_scores.game_id = ? AND high_score_players.player_id = ?
         ORDER BY high_scores.category ASC, high_scores.score DESC, high_scores.finished_at ASC, high_scores.high_score_id ASC`,
      )
      .all(gameId, playerId);
    return rows.map((row) => toGameResult(row, [readTextColumn(row, 'player_id')]));
  }

  listPersonalBests(gameId: string, playerId: string): StoredGameResult[] {
    const rows = this.database
      .prepare(
        `SELECT * FROM (
           SELECT high_scores.*, ROW_NUMBER() OVER (
             PARTITION BY category ORDER BY score DESC, finished_at ASC, high_score_id ASC
           ) AS rank_in_category
           FROM high_scores
           WHERE game_id = ?
             AND high_score_id IN (
               SELECT high_score_id FROM high_score_players WHERE player_id = ?
             )
         )
         WHERE rank_in_category = 1
         ORDER BY category`,
      )
      .all(gameId, playerId);
    return this.attachPlayers(rows);
  }

  private attachPlayers(rows: Record<string, SQLOutputValue>[]): StoredGameResult[] {
    const selectPlayers = this.database.prepare(
      'SELECT player_id FROM high_score_players WHERE high_score_id = ? ORDER BY position',
    );
    const results: StoredGameResult[] = [];
    for (const row of rows) {
      const playerIds = selectPlayers
        .all(readIntegerColumn(row, 'high_score_id'))
        .map((playerRow) => readTextColumn(playerRow, 'player_id'));
      if (playerIds.length > 0) {
        results.push(toGameResult(row, playerIds));
      }
    }
    return results;
  }
}
