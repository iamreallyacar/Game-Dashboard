import { describe, expect, it } from 'vitest';
import { openInMemoryDatabase } from '../../../apps/server/src/database/open-database.js';
import { PlayersStore } from '../../../apps/server/src/database/players-store.js';
import {
  SaveSlotsStore,
  type SaveUpdate,
  type StoredSave,
} from '../../../apps/server/src/database/save-slots-store.js';
import {
  DEVICE_A,
  DEVICE_B,
  FIXED_PLAYED_AT,
  NUMBER_SAVE_ID,
  OLD_PLAYED_AT,
  numberGameState,
} from '../../helpers/game-fixtures.js';

function setUp() {
  const database = openInMemoryDatabase();
  const players = new PlayersStore(database);
  players.createPlayer('Sam', FIXED_PLAYED_AT);
  players.createPlayer('Ana', FIXED_PLAYED_AT);
  const saves = new SaveSlotsStore(database);
  return { database, saves };
}

function storedSave(overrides: Partial<StoredSave> = {}): StoredSave {
  return {
    gameId: 'number-game',
    slotNumber: 1,
    saveId: NUMBER_SAVE_ID,
    playerId: 'Sam',
    stateJson: JSON.stringify(numberGameState()),
    stateVersion: 2,
    lockedDeviceId: DEVICE_A['x-device-id'],
    lastPlayedAt: OLD_PLAYED_AT,
    moveCount: 0,
    ...overrides,
  };
}

const UPDATE: SaveUpdate = {
  stateJson: JSON.stringify(numberGameState({ score: 20 })),
  stateVersion: 2,
  lockedDeviceId: DEVICE_B['x-device-id'],
  lastPlayedAt: FIXED_PLAYED_AT,
  moveCount: 1,
};

describe('database/save-slots-store', () => {
  it('database_save-slots-store_inserts_lists_finds_updates_and_deletes_one_save', () => {
    const { saves } = setUp();
    const first = storedSave({ slotNumber: 2, saveId: '123e4567-e89b-12d3-a456-426614174001' });
    const second = storedSave({ slotNumber: 1 });
    expect(saves.insertSave(first)).toBe(true);
    expect(saves.insertSave(second)).toBe(true);

    expect(saves.listSaves('number-game').map((save) => save.slotNumber)).toEqual([1, 2]);
    expect(saves.findSave('number-game', 1)?.saveId).toBe(NUMBER_SAVE_ID);
    expect(saves.findSave('number-game', 3)).toBeNull();

    saves.updateSave(NUMBER_SAVE_ID, UPDATE);
    expect(saves.findSave('number-game', 1)).toMatchObject(UPDATE);

    saves.deleteSave(NUMBER_SAVE_ID);
    expect(saves.findSave('number-game', 1)).toBeNull();
    expect(saves.findSave('number-game', 2)?.saveId).toBe(first.saveId);
  });

  it('database_save-slots-store_refuses_a_second_save_and_reports_a_vanished_save', () => {
    const { saves } = setUp();
    expect(saves.insertSave(storedSave())).toBe(true);
    expect(saves.insertSave(storedSave({ saveId: '123e4567-e89b-12d3-a456-426614174099' }))).toBe(
      false,
    );
    expect(() => {
      saves.updateSave('123e4567-e89b-12d3-a456-426614174099', UPDATE);
    }).toThrow();
    expect(() => {
      saves.deleteSave('123e4567-e89b-12d3-a456-426614174099');
    }).toThrow();
  });

  it('database_save-slots-store_deletes_only_the_named_save_and_leaves_a_newer_game', () => {
    const { saves } = setUp();
    const oldSaveId = '123e4567-e89b-12d3-a456-426614174001';
    const newSaveId = '123e4567-e89b-12d3-a456-426614174002';
    expect(saves.insertSave(storedSave({ slotNumber: 1, saveId: oldSaveId }))).toBe(true);
    expect(saves.insertSave(storedSave({ slotNumber: 2, saveId: newSaveId }))).toBe(true);
    saves.deleteSave(oldSaveId);
    expect(saves.findSave('number-game', 1)).toBeNull();
    expect(saves.findSave('number-game', 2)?.saveId).toBe(newSaveId);
  });

  it('database_save-slots-store_lockSave_changes_only_the_device_lock', () => {
    const { saves } = setUp();
    saves.insertSave(storedSave());
    const before = saves.findSave('number-game', 1);
    expect(before).not.toBeNull();

    saves.lockSave(NUMBER_SAVE_ID, DEVICE_B['x-device-id']);

    expect(saves.findSave('number-game', 1)).toEqual({
      ...before,
      lockedDeviceId: DEVICE_B['x-device-id'],
    });
  });
});
