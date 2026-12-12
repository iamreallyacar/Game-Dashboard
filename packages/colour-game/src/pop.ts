import type { CellIndex } from './board.js';
import type { GameState } from './game-state.js';

export type PopRefusalReason = 'cell-out-of-range' | 'empty-cell' | 'isolated-tile';

/** The popped group and its outcome, or the reason the pop was refused. */
export type PopResult =
  | {
      readonly accepted: true;
      readonly state: GameState;
      readonly poppedIndexes: readonly CellIndex[];
      readonly pointsEarned: number;
      readonly clearBonus: number;
      readonly gameOver: boolean;
    }
  | { readonly accepted: false; readonly reason: PopRefusalReason };

/** Pops the side-connected group that contains the selected tile. */
export function applyPop(state: GameState, index: CellIndex): PopResult {
  throw new Error(
    `applyPop is not implemented yet for cell ${String(index)} of ${String(state.cells.length)} cells`,
  );
}
