import { PlayersStore } from '../../../apps/server/src/database/players-store.js';
import { openInMemoryDatabase } from '../../../apps/server/src/database/open-database.js';
import { describe, expect, it } from 'vitest';

const CREATED_AT = '2026-12-03T00:00:00.000Z';

describe('database/players-store', () => {
  it('database_players-store_creates_lists_alphabetically_and_finds_case_insensitively', () => {
    const database = openInMemoryDatabase();
    const store = new PlayersStore(database);
    expect(store.createPlayer('Sam', CREATED_AT)).toBe(true);
    expect(store.createPlayer('Ana', CREATED_AT)).toBe(true);
    expect(store.listPlayerIds()).toEqual(['Ana', 'Sam']);
    expect(store.findPlayerId('sam')).toBe('Sam');
    expect(store.findPlayerId('ANA')).toBe('Ana');
    expect(store.findPlayerId('Nobody')).toBeNull();
    database.close();
  });

  it('database_players-store_rejects_duplicates_across_ascii_and_unicode_case_folding', () => {
    const database = openInMemoryDatabase();
    const store = new PlayersStore(database);
    expect(store.createPlayer('Sam', CREATED_AT)).toBe(true);
    expect(store.createPlayer('sam', CREATED_AT)).toBe(false);
    expect(store.createPlayer('Élodie', CREATED_AT)).toBe(true);
    expect(store.createPlayer('élodie', CREATED_AT)).toBe(false);
    expect(store.listPlayerIds()).toEqual(['Sam', 'Élodie']);
    expect(store.findPlayerId('élodie')).toBe('Élodie');
    database.close();
  });
});
