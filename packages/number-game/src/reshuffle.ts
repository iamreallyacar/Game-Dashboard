import type { GameState } from './game-state.js';

/** Why the Reshuffle rule refused a move. */
export type ReshuffleRefusal = 'no-uses-left';

export type ReshuffleResult =
  | { readonly accepted: true; readonly state: GameState }
  | { readonly accepted: false; readonly reason: ReshuffleRefusal };

/**
 * Arranges the digits still on the board and spends the one Reshuffle use for the round. The use
 * lasts the whole game, so a new stage does not bring it back.
 */
export function applyReshuffle(state: GameState): ReshuffleResult {
  throw new Error(
    `applyReshuffle is not implemented yet (stage ${String(state.stage)}, ${String(state.cells.length)} cells)`,
  );
}
