import { countNumbers } from './board.js';
import type { Digit } from './cell.js';
import type { GameState } from './game-state.js';
import { arrangeRemainingDigits } from './reshuffle-arrangement.js';

export type ReshuffleRefusal = 'no-uses-left';

export type ReshuffleResult =
  | { readonly accepted: true; readonly state: GameState }
  | { readonly accepted: false; readonly reason: ReshuffleRefusal };

export function applyReshuffle(state: GameState): ReshuffleResult {
  if (state.reshuffleLeft <= 0) {
    return { accepted: false, reason: 'no-uses-left' };
  }
  const digits = state.cells.filter((cell): cell is Digit => cell !== null);
  if (countNumbers(state.cells) === 0) {
    throw new Error('Reshuffle needs at least one number on the board');
  }
  const arrangement = arrangeRemainingDigits(state.randomState, digits);
  return {
    accepted: true,
    state: {
      ...state,
      cells: arrangement.value,
      reshuffleLeft: 0,
      randomState: arrangement.randomState,
    },
  };
}
