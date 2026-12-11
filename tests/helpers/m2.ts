import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { GameState as BlockGameState } from '@local/block-game';
import type { GameState as NumberGameState } from '@local/number-game';
import { HighScoresStore } from '../../apps/server/src/database/high-scores-store.js';
import {
  SaveSlotsStore,
  type StoredSave,
} from '../../apps/server/src/database/save-slots-store.js';
import { cellsFromRows as numberCellsFromRows } from '../../packages/number-game/src/test-support.js';

export const DEVICE_A = { 'x-device-id': 'device-aaaa' } as const;
export const DEVICE_B = { 'x-device-id': 'device-bbbb' } as const;
export const OLD_PLAYED_AT = '2026-11-01T08:30:00.000Z';
export const FIXED_PLAYED_AT = '2026-12-03T12:00:00.000Z';

export const NUMBER_SAVE_ID = '123e4567-e89b-12d3-a456-426614174000';
export const BLOCK_SAVE_ID = '223e4567-e89b-12d3-a456-426614174000';

const EMPTY_BLOCK_CELLS: readonly null[] = Array.from({ length: 100 }, () => null);

/** A valid Number Game state. By default it has one pair with line of sight on the top row. */
export function numberGameState(overrides: Partial<NumberGameState> = {}): NumberGameState {
  return {
    cells: numberCellsFromRows(['11........']),
    score: 0,
    stage: 1,
    difficulty: 'normal',
    addNumbersLeft: 5,
    hintsLeft: 3,
    reshuffleLeft: 0,
    randomState: 12345,
    ...overrides,
  };
}

/** A valid Block Game state with an empty board and one single-block shape in each slot. */
export function blockGameState(overrides: Partial<BlockGameState> = {}): BlockGameState {
  return {
    cells: [...EMPTY_BLOCK_CELLS],
    slots: ['single', 'square-2', 'line-3-horizontal'],
    score: 0,
    streak: 0,
    linesCleared: 0,
    shapesPlaced: 0,
    randomState: 12345,
    ...overrides,
  };
}

export interface InsertSaveOptions {
  readonly gameId: 'number-game' | 'block-game';
  readonly slotNumber: number;
  readonly playerId: string;
  readonly state: NumberGameState | BlockGameState;
  readonly saveId?: string;
  readonly stateVersion?: number;
  readonly lockedDeviceId?: string;
  readonly lastPlayedAt?: string;
  readonly moveCount?: number;
}

/** Puts one hand-made save in a slot and returns its save id. */
export function insertSave(database: DatabaseSync, options: InsertSaveOptions): string {
  const saveId = options.saveId ?? randomUUID();
  const save: StoredSave = {
    gameId: options.gameId,
    slotNumber: options.slotNumber,
    saveId,
    playerId: options.playerId,
    stateJson: JSON.stringify(options.state),
    stateVersion: options.stateVersion ?? (options.gameId === 'number-game' ? 3 : 1),
    lockedDeviceId: options.lockedDeviceId ?? DEVICE_A['x-device-id'],
    lastPlayedAt: options.lastPlayedAt ?? OLD_PLAYED_AT,
    moveCount: options.moveCount ?? 0,
  };
  if (!new SaveSlotsStore(database).insertSave(save)) {
    throw new Error(`Test slot ${String(options.slotNumber)} is already in use`);
  }
  return saveId;
}

export interface InsertResultOptions {
  readonly gameId: 'number-game' | 'block-game';
  readonly playerId: string;
  readonly score: number;
  readonly category: string;
  readonly details: Record<string, string | number>;
  readonly finishedAt: string;
  readonly detailsVersion?: number;
}

/** Writes one finished result through the real high score store. */
export function insertResult(database: DatabaseSync, options: InsertResultOptions): void {
  new HighScoresStore(database).insertResult({
    gameId: options.gameId,
    playerIds: [options.playerId],
    score: options.score,
    category: options.category,
    detailsJson: JSON.stringify(options.details),
    detailsVersion: options.detailsVersion ?? (options.gameId === 'block-game' ? 1 : 2),
    finishedAt: options.finishedAt,
  });
}

export function numberGameResult(
  playerId: string,
  score: number,
  finishedAt: string,
): InsertResultOptions {
  return {
    gameId: 'number-game',
    playerId,
    score,
    category: 'normal',
    details: { stage: 6, difficulty: 'normal' },
    finishedAt,
  };
}

export function blockGameResult(
  playerId: string,
  score: number,
  linesCleared: number,
  finishedAt: string,
): InsertResultOptions {
  return {
    gameId: 'block-game',
    playerId,
    score,
    category: 'standard',
    details: { linesCleared },
    finishedAt,
  };
}
