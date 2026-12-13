import type { RandomState } from '@local/seeded-random';
import type { ColourId } from './colour-set.js';
import type { DifficultyId } from './difficulty.js';

export interface GameState {
  readonly cells: readonly (ColourId | null)[];
  readonly score: number;
  readonly tilesLeft: number;
  readonly difficulty: DifficultyId;
  readonly randomState: RandomState;
}
