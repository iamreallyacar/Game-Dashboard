import { isColourId, type ColourId } from './colour-set.js';
import { BOARD_CELL_COUNT } from './board.js';
import { isDifficultyId, type DifficultyId } from './difficulty.js';
import type { GameState } from './game-state.js';
import { isRandomState } from '@local/seeded-random';
import { findUnknownField, isWholeNumberAtLeast, readStoredFields } from '@local/stored-values';

export class InvalidGameStateError extends Error {
  override readonly name = 'InvalidGameStateError';
}

const GAME_STATE_KEYS: readonly (keyof GameState)[] = [
  'cells',
  'score',
  'tilesLeft',
  'difficulty',
  'randomState',
];

function fail(message: string): never {
  throw new InvalidGameStateError(`Invalid game state: ${message}`);
}

function readCells(value: unknown): (ColourId | null)[] {
  if (!Array.isArray(value)) {
    fail('cells must be an array');
  }
  if (value.length !== BOARD_CELL_COUNT) {
    fail(`cells must hold exactly ${String(BOARD_CELL_COUNT)} tiles, got ${String(value.length)}`);
  }
  return value.map((cell: unknown, index): ColourId | null => {
    if (cell !== null && !isColourId(cell)) {
      fail(`cell ${String(index)} must be a known colour or empty`);
    }
    return cell;
  });
}

function readDifficulty(value: unknown): DifficultyId {
  if (!isDifficultyId(value)) {
    fail('difficulty must be one of easy, normal, hard');
  }
  return value;
}

/**
 * Checks that a stored value is a well formed Colour Game state and returns it typed. Throws an
 * InvalidGameStateError naming the first problem found, so a broken save is never loaded.
 */
export function parseGameState(value: unknown): GameState {
  const record = readStoredFields(value) ?? fail('expected an object');
  const unknownField = findUnknownField(record, GAME_STATE_KEYS);
  if (unknownField !== null) {
    fail(`unknown field '${unknownField}'`);
  }

  const cells = readCells(record.get('cells'));
  const filledCellCount = cells.filter((cell) => cell !== null).length;
  const score = record.get('score');
  if (!isWholeNumberAtLeast(score, 0)) {
    fail('score must be a whole number of 0 or more');
  }
  const tilesLeft = record.get('tilesLeft');
  if (!isWholeNumberAtLeast(tilesLeft, 0) || tilesLeft > BOARD_CELL_COUNT) {
    fail(`tilesLeft must be a whole number from 0 to ${String(BOARD_CELL_COUNT)}`);
  }
  if (tilesLeft !== filledCellCount) {
    fail(`tilesLeft must equal the ${String(filledCellCount)} filled tiles`);
  }
  const difficulty = readDifficulty(record.get('difficulty'));
  const randomState = record.get('randomState');
  if (!isRandomState(randomState)) {
    fail('randomState must be a whole number from 0 to 4294967295');
  }

  return { cells, score, tilesLeft, difficulty, randomState };
}
