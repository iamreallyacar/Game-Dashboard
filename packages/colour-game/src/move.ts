import type { CellIndex } from './board.js';
import type { GameState } from './game-state.js';
import { applyPop, type PopResult } from './pop.js';

export interface ColourGameMove {
  readonly type: 'pop';
  readonly index: CellIndex;
}

export type MoveResult = PopResult;

export function applyMove(state: GameState, move: ColourGameMove): MoveResult {
  return applyPop(state, move.index);
}
