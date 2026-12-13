import { readStoredFields, type StoredFormatUpgrade } from '@local/stored-values';
import { BOARD_WIDTH } from './game-state.js';

function removeStoredWidth(stored: unknown, storedKind: string): unknown {
  const fields = readStoredFields(stored);
  if (fields === null) {
    throw new Error(`Cannot upgrade ${storedKind}: expected an object`);
  }
  const width = fields.get('width');
  if (width !== BOARD_WIDTH) {
    throw new Error(
      `Cannot upgrade ${storedKind}: width must be ${String(BOARD_WIDTH)}, got ${JSON.stringify(width)}`,
    );
  }
  fields.delete('width');
  return Object.fromEntries(fields);
}

function addReshuffleUse(stored: unknown): unknown {
  const fields = readStoredFields(stored);
  if (fields === null) {
    throw new Error('Cannot upgrade a stored game state: expected an object');
  }
  fields.set('reshuffleLeft', 1);
  return Object.fromEntries(fields);
}

export const GAME_STATE_UPGRADES: readonly StoredFormatUpgrade[] = [
  (stored) => removeStoredWidth(stored, 'a stored game state'),
  addReshuffleUse,
];

export const SUMMARY_DETAILS_UPGRADES: readonly StoredFormatUpgrade[] = [
  (stored) => removeStoredWidth(stored, 'stored summary details'),
];
