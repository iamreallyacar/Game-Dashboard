import { isDigit, type Cell } from './cell.js';
import { countNumbers } from './board.js';
import {
  DIFFICULTY_PRESETS,
  isDifficultyId,
  type DifficultyId,
  type HintAllowance,
} from './difficulty.js';
import { BOARD_WIDTH, type GameState } from './game-state.js';
import { isRandomState } from '@local/seeded-random';
import { findUnknownField, isWholeNumberAtLeast, readStoredFields } from '@local/stored-values';

export class InvalidGameStateError extends Error {
  override readonly name = 'InvalidGameStateError';
}

const GAME_STATE_KEYS: readonly (keyof GameState)[] = [
  'cells',
  'score',
  'stage',
  'difficulty',
  'addNumbersLeft',
  'hintsLeft',
  'reshuffleLeft',
  'randomState',
];

function fail(message: string): never {
  throw new InvalidGameStateError(`Invalid game state: ${message}`);
}

function readCells(value: unknown): Cell[] {
  if (!Array.isArray(value)) {
    fail('cells must be an array');
  }
  const cells = value.map((cell: unknown, index): Cell => {
    if (cell !== null && !isDigit(cell)) {
      fail(`cell ${String(index)} must be null or a whole number from 1 to 9`);
    }
    return cell;
  });
  if (cells.length === 0 || cells.length % BOARD_WIDTH !== 0) {
    fail(`cells must fill whole rows of ${String(BOARD_WIDTH)}, got ${String(cells.length)} cells`);
  }
  for (let rowStart = 0; rowStart < cells.length; rowStart += BOARD_WIDTH) {
    if (countNumbers(cells.slice(rowStart, rowStart + BOARD_WIDTH)) === 0) {
      fail(`row ${String(rowStart / BOARD_WIDTH + 1)} is empty and should have been removed`);
    }
  }
  return cells;
}

function readDifficulty(value: unknown): DifficultyId {
  if (!isDifficultyId(value)) {
    fail(`difficulty must be one of ${Object.keys(DIFFICULTY_PRESETS).join(', ')}`);
  }
  return value;
}

function readAddNumbersLeft(value: unknown, difficulty: DifficultyId): number {
  const maximum = DIFFICULTY_PRESETS[difficulty].addNumbersUsesPerStage;
  if (!isWholeNumberAtLeast(value, 0) || value > maximum) {
    fail(`addNumbersLeft must be a whole number from 0 to ${String(maximum)}`);
  }
  return value;
}

function readReshuffleLeft(value: unknown): number {
  if (!isWholeNumberAtLeast(value, 0) || value > 1) {
    fail('reshuffleLeft must be a whole number from 0 to 1');
  }
  return value;
}

function readHintsLeft(value: unknown, difficulty: DifficultyId): HintAllowance {
  const hintsPerStage = DIFFICULTY_PRESETS[difficulty].hintsPerStage;
  if (hintsPerStage === 'unlimited') {
    if (value !== 'unlimited') {
      fail(`hintsLeft must be 'unlimited' on ${difficulty}`);
    }
    return value;
  }
  if (!isWholeNumberAtLeast(value, 0) || value > hintsPerStage) {
    fail(`hintsLeft must be a whole number from 0 to ${String(hintsPerStage)}`);
  }
  return value;
}

/**
 * Checks that a stored value is a well formed game state and returns it typed. Throws an
 * InvalidGameStateError naming the first problem found, so a broken save is never loaded.
 */
export function parseGameState(value: unknown): GameState {
  const record = readStoredFields(value) ?? fail('expected an object');
  const unknownField = findUnknownField(record, GAME_STATE_KEYS);
  if (unknownField !== null) {
    fail(`unknown field '${unknownField}'`);
  }

  const cells = readCells(record.get('cells'));
  const score = record.get('score');
  if (!isWholeNumberAtLeast(score, 0)) {
    fail('score must be a whole number of 0 or more');
  }
  const stage = record.get('stage');
  if (!isWholeNumberAtLeast(stage, 1)) {
    fail('stage must be a whole number of 1 or more');
  }
  const difficulty = readDifficulty(record.get('difficulty'));
  const randomState = record.get('randomState');
  if (!isRandomState(randomState)) {
    fail('randomState must be a whole number from 0 to 4294967295');
  }

  return {
    cells,
    score,
    stage,
    difficulty,
    addNumbersLeft: readAddNumbersLeft(record.get('addNumbersLeft'), difficulty),
    hintsLeft: readHintsLeft(record.get('hintsLeft'), difficulty),
    reshuffleLeft: readReshuffleLeft(record.get('reshuffleLeft')),
    randomState,
  };
}
