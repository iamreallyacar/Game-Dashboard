import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { GameState as BlockGameState } from '@local/block-game';
import {
  COLOUR_DEFINITIONS,
  type ColourId,
  type DifficultyId as ColourDifficultyId,
  type GameState as ColourGameState,
} from '@local/colour-game';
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
export const COLOUR_SAVE_ID = '423e4567-e89b-12d3-a456-426614174000';
export const OTHER_COLOUR_SAVE_ID = '523e4567-e89b-12d3-a456-426614174000';

const EMPTY_BLOCK_CELLS: readonly null[] = Array.from({ length: 100 }, () => null);
const FULL_COLOUR_BOARD: readonly ColourId[] = Array.from({ length: 100 }, () => 'red');

const LETTER_COLOURS: Readonly<Record<string, ColourId | null>> = {
  R: 'red',
  B: 'blue',
  G: 'green',
  Y: 'yellow',
  P: 'purple',
  '.': null,
};

const COLOUR_LETTERS: Readonly<Record<ColourId, string>> = {
  red: 'R',
  blue: 'B',
  green: 'G',
  yellow: 'Y',
  purple: 'P',
};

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

export function colourCellsFromRows(rows: readonly string[]): readonly (ColourId | null)[] {
  if (rows.length !== 10) {
    throw new Error(`A Colour Game board needs 10 rows, got ${String(rows.length)}`);
  }
  return rows.flatMap((row, rowIndex) => {
    if (row.length !== 10) {
      throw new Error(`Row ${String(rowIndex + 1)} needs 10 cells, got ${String(row.length)}`);
    }
    return Array.from(row, (letter, columnIndex) => {
      const colour = LETTER_COLOURS[letter];
      if (colour === undefined) {
        throw new Error(
          `Unknown board letter '${letter}' at row ${String(rowIndex + 1)} column ${String(columnIndex + 1)}`,
        );
      }
      return colour;
    });
  });
}

export interface ColourStateFromRowsOptions {
  readonly score?: number;
  readonly difficulty?: ColourDifficultyId;
  readonly randomState?: number;
}

export function colourStateFromRows(
  rows: readonly string[],
  options: ColourStateFromRowsOptions = {},
): ColourGameState {
  const cells = colourCellsFromRows(rows);
  return {
    cells,
    score: options.score ?? 0,
    tilesLeft: cells.filter((cell) => cell !== null).length,
    difficulty: options.difficulty ?? 'normal',
    randomState: options.randomState ?? 12345,
  };
}

export function colourTileLabel(cells: readonly (ColourId | null)[], index: number): string {
  const row = Math.floor(index / 10) + 1;
  const column = (index % 10) + 1;
  const colour = cells[index];
  if (colour === undefined) {
    throw new Error(`Cell ${String(index)} is outside the board`);
  }
  if (colour === null) {
    return `Empty, row ${String(row)} column ${String(column)}`;
  }
  const definition = COLOUR_DEFINITIONS[colour];
  return `${definition.name} ${definition.symbolLabel}, row ${String(row)} column ${String(column)}`;
}

export function colourTileLabels(cells: readonly (ColourId | null)[]): readonly string[] {
  return cells.map((_, index) => colourTileLabel(cells, index));
}

export function colourLetter(colour: ColourId): string {
  return COLOUR_LETTERS[colour];
}

export type FixtureGameId = 'number-game' | 'block-game' | 'colour-game';

export interface InsertSaveOptions {
  readonly gameId: FixtureGameId;
  readonly slotNumber: number;
  readonly playerId: string;
  readonly state: NumberGameState | BlockGameState | ColourGameState;
  readonly saveId?: string;
  readonly stateVersion?: number;
  readonly lockedDeviceId?: string;
  readonly lastPlayedAt?: string;
  readonly moveCount?: number;
}

export function insertSave(database: DatabaseSync, options: InsertSaveOptions): string {
  const saveId = options.saveId ?? randomUUID();
  const defaultVersion = options.gameId === 'number-game' ? 3 : 1;
  const save: StoredSave = {
    gameId: options.gameId,
    slotNumber: options.slotNumber,
    saveId,
    playerId: options.playerId,
    stateJson: JSON.stringify(options.state),
    stateVersion: options.stateVersion ?? defaultVersion,
    lockedDeviceId: options.lockedDeviceId ?? DEVICE_A['x-device-id'],
    lastPlayedAt: options.lastPlayedAt ?? OLD_PLAYED_AT,
    moveCount: options.moveCount ?? 0,
  };
  if (!new SaveSlotsStore(database).insertSave(save)) {
    throw new Error(`Test slot ${String(options.slotNumber)} is already in use`);
  }
  return saveId;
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

export function insertColourSave(database: DatabaseSync, options: InsertColourSaveOptions): string {
  return insertSave(database, {
    ...options,
    gameId: 'colour-game',
    state: options.state ?? colourGameState(),
  });
}

export interface InsertResultOptions {
  readonly gameId: FixtureGameId;
  readonly playerId: string;
  readonly score: number;
  readonly category: string;
  readonly details: Record<string, string | number>;
  readonly finishedAt: string;
  readonly detailsVersion?: number;
}

export function insertResult(database: DatabaseSync, options: InsertResultOptions): void {
  const defaultVersion = options.gameId === 'number-game' ? 2 : 1;
  new HighScoresStore(database).insertResult({
    gameId: options.gameId,
    playerIds: [options.playerId],
    score: options.score,
    category: options.category,
    detailsJson: JSON.stringify(options.details),
    detailsVersion: options.detailsVersion ?? defaultVersion,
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

export function colourGameResult(
  playerId: string,
  score: number,
  category: ColourDifficultyId,
  tilesLeft: number,
  finishedAt: string,
): InsertResultOptions {
  return {
    gameId: 'colour-game',
    playerId,
    score,
    category,
    details: { tilesLeft },
    finishedAt,
  };
}
