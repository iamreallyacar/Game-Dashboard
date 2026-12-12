import type { GameState } from './game-state.js';

/** Reports whether no tiles remain or no two same-colour tiles touch on a side. */
export function isGameOver(state: Pick<GameState, 'cells'>): boolean {
  throw new Error(`isGameOver is not implemented yet for ${String(state.cells.length)} cells`);
}
