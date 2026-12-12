import { BOARD_WIDTH } from './board.js';
import type { GameState } from './game-state.js';

/** Reports whether no tiles remain or no two same-colour tiles touch on a side. */
export function isGameOver(state: Pick<GameState, 'cells'>): boolean {
  const { cells } = state;
  for (let index = 0; index < cells.length; index += 1) {
    const colour = cells[index];
    if (colour === null || colour === undefined) {
      continue;
    }
    const hasRightNeighbour = index % BOARD_WIDTH < BOARD_WIDTH - 1;
    const hasLowerNeighbour = index + BOARD_WIDTH < cells.length;
    if (
      (hasRightNeighbour && cells[index + 1] === colour) ||
      (hasLowerNeighbour && cells[index + BOARD_WIDTH] === colour)
    ) {
      return false;
    }
  }
  // No side-touching pair is left, whether some tiles remain or the board is empty.
  return true;
}
