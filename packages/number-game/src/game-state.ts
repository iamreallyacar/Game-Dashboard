import type { Cell } from './cell.js';
import type { DifficultyId, HintAllowance } from './difficulty.js';
import type { RandomState } from '@local/seeded-random';

/** The board is always this many cells wide and starts this many rows tall. */
export const BOARD_WIDTH = 10;

/** Position of a cell in reading order, starting at 0 for row 1 column 1. */
export type CellIndex = number;

/**
 * The full state of one Number Game. It holds only plain JSON values, so
 * JSON.parse(JSON.stringify(state)) gives back an identical state.
 */
export interface GameState {
  /**
   * Every cell in reading order. The length is always a whole number of rows, so the last row is
   * padded with empty cells after Add Numbers. The board always holds at least one number.
   */
  readonly cells: readonly Cell[];
  readonly score: number;
  /** Current stage, starting at 1. */
  readonly stage: number;
  readonly difficulty: DifficultyId;
  readonly addNumbersLeft: number;
  readonly hintsLeft: HintAllowance;
  /**
   * Reshuffle uses left for the whole round, 0 or 1. It stays optional while the Reshuffle work is
   * unfinished so earlier state fixtures still type check; the finished stored format requires it.
   */
  readonly reshuffleLeft?: number;
  readonly randomState: RandomState;
}
