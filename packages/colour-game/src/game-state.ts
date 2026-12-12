import type { RandomState } from '@local/seeded-random';
import type { ColourId } from './colour-set.js';
import type { DifficultyId } from './difficulty.js';

/** The full state of one Colour Game. It holds only plain JSON values. */
export interface GameState {
  readonly cells: readonly ColourId[];
  readonly score: number;
  readonly tilesLeft: number;
  readonly difficulty: DifficultyId;
  readonly randomState: RandomState;
}
