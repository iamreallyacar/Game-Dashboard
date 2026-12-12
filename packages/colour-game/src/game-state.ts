import type { RandomState } from '@local/seeded-random';
import type { ColourId } from './colour-set.js';
import type { DifficultyId } from './difficulty.js';

/** The full state of one Colour Game. It holds only plain JSON values. */
export interface GameState {
  // A popped tile leaves an empty cell behind, so a saved board can hold nulls.
  readonly cells: readonly (ColourId | null)[];
  readonly score: number;
  readonly tilesLeft: number;
  readonly difficulty: DifficultyId;
  readonly randomState: RandomState;
}
