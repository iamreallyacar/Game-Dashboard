import type { CellIndex } from './board.js';
import type { GameState } from './game-state.js';
import type { PopResult } from './pop.js';

/** The one move a Colour Game player can make: a pop at a selected tile. */
export interface ColourGameMove {
  readonly type: 'pop';
  readonly index: CellIndex;
}

/** The same accepted or refused shape as a pop. */
export type MoveResult = PopResult;

/** Applies the one Colour Game move and returns its outcome. */
export function applyMove(state: GameState, move: ColourGameMove): MoveResult {
  throw new Error(
    `applyMove is not implemented yet for a pop at cell ${String(move.index)} of ${String(state.cells.length)} cells`,
  );
}
