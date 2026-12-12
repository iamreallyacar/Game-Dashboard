import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { ColourId, GameState as ColourGameState } from '@local/colour-game';
import {
  SaveSlotsStore,
  type StoredSave,
} from '../../apps/server/src/database/save-slots-store.js';
import { DEVICE_A, OLD_PLAYED_AT } from './m2.js';

export const COLOUR_SAVE_ID = '423e4567-e89b-12d3-a456-426614174000';
export const OTHER_COLOUR_SAVE_ID = '523e4567-e89b-12d3-a456-426614174000';

const FULL_COLOUR_BOARD: readonly ColourId[] = Array.from({ length: 100 }, () => 'red');

/** A valid M9 Colour Game state: a full 100-tile board and 100 tiles left. */
export function colourGameState(overrides: Partial<ColourGameState> = {}): ColourGameState {
  return {
    cells: FULL_COLOUR_BOARD,
    score: 0,
    tilesLeft: 100,
    difficulty: 'normal',
    randomState: 12345,
    ...overrides,
  };
}

export interface InsertColourSaveOptions {
  readonly slotNumber: number;
  readonly playerId: string;
  readonly state?: ColourGameState;
  readonly saveId?: string;
  readonly stateVersion?: number;
  readonly lockedDeviceId?: string;
  readonly lastPlayedAt?: string;
  readonly moveCount?: number;
}

/** Puts one hand-made Colour Game save in a slot and returns its save id. */
export function insertColourSave(database: DatabaseSync, options: InsertColourSaveOptions): string {
  const saveId = options.saveId ?? randomUUID();
  const save: StoredSave = {
    gameId: 'colour-game',
    slotNumber: options.slotNumber,
    saveId,
    playerId: options.playerId,
    stateJson: JSON.stringify(options.state ?? colourGameState()),
    stateVersion: options.stateVersion ?? 1,
    lockedDeviceId: options.lockedDeviceId ?? DEVICE_A['x-device-id'],
    lastPlayedAt: options.lastPlayedAt ?? OLD_PLAYED_AT,
    moveCount: options.moveCount ?? 0,
  };
  if (!new SaveSlotsStore(database).insertSave(save)) {
    throw new Error(`Test slot ${String(options.slotNumber)} is already in use`);
  }
  return saveId;
}
