import type { DatabaseSync } from 'node:sqlite';
import { readChangedRowCount, readTextColumn } from './row-values.js';

export function foldPlayerId(playerId: string): string {
  return playerId.toLowerCase();
}

export class PlayersStore {
  constructor(private readonly database: DatabaseSync) {}

  listPlayerIds(): string[] {
    return this.database
      .prepare('SELECT player_id FROM players ORDER BY player_id')
      .all()
      .map((row) => readTextColumn(row, 'player_id'));
  }

  createPlayer(playerId: string, createdAt: string): boolean {
    const result = this.database
      .prepare(
        'INSERT INTO players (player_id, player_key, created_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING',
      )
      .run(playerId, foldPlayerId(playerId), createdAt);
    return readChangedRowCount(result) === 1;
  }

  findPlayerId(playerId: string): string | null {
    const row = this.database
      .prepare('SELECT player_id FROM players WHERE player_key = ?')
      .get(foldPlayerId(playerId));
    return row === undefined ? null : readTextColumn(row, 'player_id');
  }
}
