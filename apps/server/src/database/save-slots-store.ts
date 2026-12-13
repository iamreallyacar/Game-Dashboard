import type { DatabaseSync, SQLOutputValue } from 'node:sqlite';
import { readChangedRowCount, readIntegerColumn, readTextColumn } from './row-values.js';

export interface StoredSave {
  readonly gameId: string;
  readonly slotNumber: number;
  readonly saveId: string;
  readonly playerId: string;
  readonly stateJson: string;
  readonly stateVersion: number;
  readonly lockedDeviceId: string;
  readonly lastPlayedAt: string;
  readonly moveCount: number;
}

export interface SaveUpdate {
  readonly stateJson: string;
  readonly stateVersion: number;
  readonly lockedDeviceId: string;
  readonly lastPlayedAt: string;
  readonly moveCount: number;
}

function toStoredSave(row: Record<string, SQLOutputValue>): StoredSave {
  return {
    gameId: readTextColumn(row, 'game_id'),
    slotNumber: readIntegerColumn(row, 'slot_number'),
    saveId: readTextColumn(row, 'save_id'),
    playerId: readTextColumn(row, 'player_id'),
    stateJson: readTextColumn(row, 'state_json'),
    stateVersion: readIntegerColumn(row, 'state_version'),
    lockedDeviceId: readTextColumn(row, 'locked_device_id'),
    lastPlayedAt: readTextColumn(row, 'last_played_at'),
    moveCount: readIntegerColumn(row, 'move_count'),
  };
}

export class SaveSlotsStore {
  constructor(private readonly database: DatabaseSync) {}

  listSaves(gameId: string): StoredSave[] {
    return this.database
      .prepare('SELECT * FROM save_slots WHERE game_id = ? ORDER BY slot_number')
      .all(gameId)
      .map(toStoredSave);
  }

  findSave(gameId: string, slotNumber: number): StoredSave | null {
    const row = this.database
      .prepare('SELECT * FROM save_slots WHERE game_id = ? AND slot_number = ?')
      .get(gameId, slotNumber);
    return row === undefined ? null : toStoredSave(row);
  }

  insertSave(save: StoredSave): boolean {
    const result = this.database
      .prepare(
        `INSERT INTO save_slots
           (game_id, slot_number, save_id, player_id, state_json, state_version,
            locked_device_id, last_played_at, move_count)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT DO NOTHING`,
      )
      .run(
        save.gameId,
        save.slotNumber,
        save.saveId,
        save.playerId,
        save.stateJson,
        save.stateVersion,
        save.lockedDeviceId,
        save.lastPlayedAt,
        save.moveCount,
      );
    return readChangedRowCount(result) === 1;
  }

  updateSave(saveId: string, update: SaveUpdate): void {
    const result = this.database
      .prepare(
        `UPDATE save_slots
         SET state_json = ?, state_version = ?, locked_device_id = ?, last_played_at = ?,
             move_count = ?
         WHERE save_id = ?`,
      )
      .run(
        update.stateJson,
        update.stateVersion,
        update.lockedDeviceId,
        update.lastPlayedAt,
        update.moveCount,
        saveId,
      );
    if (readChangedRowCount(result) !== 1) {
      throw new Error(`Save ${saveId} vanished while being updated`);
    }
  }

  lockSave(saveId: string, lockedDeviceId: string): void {
    const result = this.database
      .prepare('UPDATE save_slots SET locked_device_id = ? WHERE save_id = ?')
      .run(lockedDeviceId, saveId);
    if (readChangedRowCount(result) !== 1) {
      throw new Error(`Save ${saveId} vanished while being locked`);
    }
  }

  deleteSave(saveId: string): void {
    const result = this.database.prepare('DELETE FROM save_slots WHERE save_id = ?').run(saveId);
    if (readChangedRowCount(result) !== 1) {
      throw new Error(`Save ${saveId} vanished before it could be deleted`);
    }
  }
}
