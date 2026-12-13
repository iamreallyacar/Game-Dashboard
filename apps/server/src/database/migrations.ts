import type { DatabaseSync } from 'node:sqlite';
import { foldPlayerId } from './fold-player-id.js';
import { readTextColumn } from './row-values.js';
import { runInTransaction } from './run-in-transaction.js';

export const MIGRATIONS: readonly string[] = [
  `
  CREATE TABLE players (
    player_id TEXT PRIMARY KEY COLLATE NOCASE,
    created_at TEXT NOT NULL
  ) STRICT;

  CREATE TABLE save_slots (
    game_id TEXT NOT NULL,
    slot_number INTEGER NOT NULL,
    player_id TEXT NOT NULL REFERENCES players (player_id),
    state_json TEXT NOT NULL,
    locked_device_id TEXT NOT NULL,
    last_played_at TEXT NOT NULL,
    PRIMARY KEY (game_id, slot_number)
  ) STRICT;

  CREATE TABLE high_scores (
    high_score_id INTEGER PRIMARY KEY,
    game_id TEXT NOT NULL,
    player_id TEXT NOT NULL REFERENCES players (player_id),
    score INTEGER NOT NULL,
    category TEXT NOT NULL,
    details_json TEXT NOT NULL,
    finished_at TEXT NOT NULL
  ) STRICT;

  CREATE INDEX high_scores_by_game_and_score ON high_scores (game_id, category, score DESC);
  `,
  `
  ALTER TABLE save_slots ADD COLUMN state_version INTEGER NOT NULL DEFAULT 1;
  ALTER TABLE high_scores ADD COLUMN details_version INTEGER NOT NULL DEFAULT 1;
  `,
  `
  CREATE TABLE save_slots_with_save_ids (
    game_id TEXT NOT NULL,
    slot_number INTEGER NOT NULL,
    save_id TEXT NOT NULL UNIQUE,
    player_id TEXT NOT NULL REFERENCES players (player_id),
    state_json TEXT NOT NULL,
    state_version INTEGER NOT NULL,
    locked_device_id TEXT NOT NULL,
    last_played_at TEXT NOT NULL,
    PRIMARY KEY (game_id, slot_number)
  ) STRICT;

  INSERT INTO save_slots_with_save_ids
    (game_id, slot_number, save_id, player_id, state_json, state_version, locked_device_id,
     last_played_at)
  SELECT game_id, slot_number,
    lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-' || hex(randomblob(2)) || '-' ||
      hex(randomblob(2)) || '-' || hex(randomblob(6))),
    player_id, state_json, state_version, locked_device_id, last_played_at
  FROM save_slots;

  DROP TABLE save_slots;
  ALTER TABLE save_slots_with_save_ids RENAME TO save_slots;
  `,
  `
  DELETE FROM save_slots
  WHERE game_id = 'number-game' AND json_extract(state_json, '$.width') <> 10;

  DELETE FROM high_scores
  WHERE game_id = 'number-game' AND json_extract(details_json, '$.width') <> 10;
  `,
  `
  DELETE FROM save_slots WHERE game_id = 'block-game';
  DELETE FROM high_scores WHERE game_id = 'block-game';
  `,
  `
  DELETE FROM save_slots WHERE game_id = 'disk-game';
  DELETE FROM high_scores WHERE game_id = 'disk-game';
  `,
  `
  CREATE TABLE high_scores_without_player (
    high_score_id INTEGER PRIMARY KEY,
    game_id TEXT NOT NULL,
    score INTEGER NOT NULL,
    category TEXT NOT NULL,
    details_json TEXT NOT NULL,
    details_version INTEGER NOT NULL,
    finished_at TEXT NOT NULL
  ) STRICT;

  INSERT INTO high_scores_without_player
    (high_score_id, game_id, score, category, details_json, details_version, finished_at)
  SELECT high_score_id, game_id, score, category, details_json, details_version, finished_at
  FROM high_scores;

  CREATE TABLE staged_result_players AS
  SELECT high_score_id, player_id FROM high_scores;

  DROP TABLE high_scores;
  ALTER TABLE high_scores_without_player RENAME TO high_scores;
  CREATE INDEX high_scores_by_game_and_score ON high_scores (game_id, category, score DESC);

  CREATE TABLE high_score_players (
    high_score_id INTEGER NOT NULL REFERENCES high_scores (high_score_id) ON DELETE CASCADE,
    player_id TEXT NOT NULL REFERENCES players (player_id),
    position INTEGER NOT NULL,
    PRIMARY KEY (high_score_id, position)
  ) STRICT;

  CREATE INDEX high_score_players_by_player ON high_score_players (player_id);

  INSERT INTO high_score_players (high_score_id, player_id, position)
  SELECT high_score_id, player_id, 0 FROM staged_result_players;

  DROP TABLE staged_result_players;
  `,
  `
  ALTER TABLE players ADD COLUMN player_key TEXT;
  UPDATE players SET player_key = fold_player_id(player_id);
  CREATE UNIQUE INDEX players_by_player_key ON players (player_key);
  `,
  `
  ALTER TABLE save_slots ADD COLUMN move_count INTEGER NOT NULL DEFAULT 0;
  `,
  `
  DELETE FROM save_slots WHERE game_id = 'survivor-game';
  DELETE FROM high_scores WHERE game_id = 'survivor-game';
  `,
];

const PLAYER_KEY_MIGRATION_VERSION = 8;

function assertNoPlayerIdsDifferingOnlyInCase(database: DatabaseSync): void {
  const idsByKey = new Map<string, string[]>();
  for (const row of database.prepare('SELECT player_id FROM players').all()) {
    const playerId = readTextColumn(row, 'player_id');
    const key = foldPlayerId(playerId);
    idsByKey.set(key, [...(idsByKey.get(key) ?? []), playerId]);
  }
  const clashes = [...idsByKey.values()].filter((playerIds) => playerIds.length > 1);
  if (clashes.length > 0) {
    const described = clashes.map((playerIds) => playerIds.join(' / ')).join('; ');
    throw new Error(
      `Player IDs that differ only in letter case must be resolved by hand first: ${described}`,
    );
  }
}

function readSchemaVersion(database: DatabaseSync): number {
  const row = database.prepare('PRAGMA user_version').get();
  const version = row?.['user_version'];
  if (typeof version !== 'number') {
    throw new Error('Could not read the database schema version');
  }
  return version;
}

export function runMigrations(database: DatabaseSync): void {
  const currentVersion = readSchemaVersion(database);
  if (currentVersion > MIGRATIONS.length) {
    throw new Error(
      `Database schema version ${String(currentVersion)} is newer than this server supports ` +
        `(${String(MIGRATIONS.length)}). Update the server before using this database`,
    );
  }
  database.function('fold_player_id', (playerId) => foldPlayerId(String(playerId)));
  for (const [index, migration] of MIGRATIONS.entries()) {
    const targetVersion = index + 1;
    if (targetVersion <= currentVersion) {
      continue;
    }
    try {
      runInTransaction(database, () => {
        if (targetVersion === PLAYER_KEY_MIGRATION_VERSION) {
          assertNoPlayerIdsDifferingOnlyInCase(database);
        }
        database.exec(migration);
        database.exec(`PRAGMA user_version = ${String(targetVersion)}`);
      });
    } catch (error) {
      throw new Error(`Database migration to version ${String(targetVersion)} failed`, {
        cause: error,
      });
    }
  }
}
