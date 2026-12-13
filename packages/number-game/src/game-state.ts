import type { Cell } from './cell.js';
import type { DifficultyId, HintAllowance } from './difficulty.js';
import type { RandomState } from '@local/seeded-random';

export const BOARD_WIDTH = 10;

export type CellIndex = number;

export interface GameState {
  readonly cells: readonly Cell[];
  readonly score: number;
  readonly stage: number;
  readonly difficulty: DifficultyId;
  readonly addNumbersLeft: number;
  readonly hintsLeft: HintAllowance;
  readonly reshuffleLeft: number;
  readonly randomState: RandomState;
}
