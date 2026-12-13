import { chmodSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { MIGRATIONS, runMigrations } from '../../../apps/server/src/database/migrations.js';
import {
  openDatabase,
  openInMemoryDatabase,
} from '../../../apps/server/src/database/open-database.js';
import { PlayersStore } from '../../../apps/server/src/database/players-store.js';
import { makeTempFolder as createTempFolder } from '../../helpers/server.js';

const createdFolders: string[] = [];

function makeTempFolder(): string {
  const folder = createTempFolder('game-dashboard-open-database-');
  createdFolders.push(folder);
  return folder;
}

afterEach(() => {
  for (const folder of createdFolders.splice(0)) {
    chmodSync(folder, 0o700);
    rmSync(folder, { recursive: true, force: true });
  }
});

describe('database/open-database', () => {
  it('database_open-database_creates_a_missing_nested_data_folder_and_database_file', () => {
    const dataDir = join(makeTempFolder(), 'nested', 'data');
    const database = openDatabase(dataDir);
    expect(existsSync(dataDir)).toBe(true);
    expect(readdirSync(dataDir)).toContain('number-game-dashboard.sqlite');
    database.close();
  });

  it('database_open-database_opens_an_isolated_migrated_in_memory_database', () => {
    const first = openInMemoryDatabase();
    const second = openInMemoryDatabase();
    const tables = first
      .prepare("SELECT name FROM sqlite_schema WHERE type = 'table' ORDER BY name")
      .all()
      .map((row) => row['name']);
    expect(tables).toEqual(['high_score_players', 'high_scores', 'players', 'save_slots']);
    expect(first.prepare('PRAGMA user_version').get()).toMatchObject({
      user_version: MIGRATIONS.length,
    });
    first.close();
    expect(second.isOpen).toBe(true);
    second.close();
  });

  it('database_open-database_persists_players_across_close_and_reopen', () => {
    const dataDir = join(makeTempFolder(), 'data');
    const first = openDatabase(dataDir);
    expect(new PlayersStore(first).createPlayer('Sam', '2026-12-03T00:00:00.000Z')).toBe(true);
    first.close();

    const reopened = openDatabase(dataDir);
    expect(new PlayersStore(reopened).listPlayerIds()).toEqual(['Sam']);
    reopened.close();
  });

  it.skipIf(process.getuid?.() === 0)(
    'database_open-database_names_the_folder_and_user_when_it_is_not_writable',
    () => {
      const dataDir = makeTempFolder();
      chmodSync(dataDir, 0o500);
      expect(() => openDatabase(dataDir)).toThrow(dataDir);
      expect(() => openDatabase(dataDir)).toThrow(String(process.getuid?.()));
    },
  );

  it('database_migrations_runs_idempotently_to_the_latest_version', () => {
    const database = new DatabaseSync(':memory:');
    database.exec('PRAGMA user_version = 0');
    runMigrations(database);
    runMigrations(database);
    expect(database.prepare('PRAGMA user_version').get()).toMatchObject({
      user_version: MIGRATIONS.length,
    });
    database.close();
  });

  it('database_migrations_refuses_a_database_with_a_newer_schema_version', () => {
    const database = new DatabaseSync(':memory:');
    database.exec('PRAGMA user_version = 99');
    expect(() => {
      runMigrations(database);
    }).toThrow('newer than this server supports');
    database.close();
  });
});
