import { BOARD_WIDTH, collapseBoard, type CellIndex } from './board.js';
import { findTileGroup } from './group.js';
import { clearBonus, groupPoints } from './scoring.js';
import { isGameOver } from './game-over.js';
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
  if (!Number.isInteger(index) || index < 0 || index >= state.cells.length) {
    return { accepted: false, reason: 'cell-out-of-range' };
  }
  const group = findTileGroup(state.cells, index);
  if (group === null) {
    return { accepted: false, reason: 'empty-cell' };
  }
  if (group.indexes.length < 2) {
    return { accepted: false, reason: 'isolated-tile' };
  }

  const remaining: (GameState['cells'][number])[] = [...state.cells];
  for (const poppedIndex of group.indexes) {
    remaining[poppedIndex] = null;
  }
  const cells = collapseBoard(remaining, BOARD_WIDTH);
  const tilesLeft = cells.filter((cell) => cell !== null).length;
  const pointsEarned = groupPoints(group.indexes.length);
  const gameOver = isGameOver({ cells });
  // The clear bonus rewards finishing the board, so it is only added by the pop that ends it.
  const bonus = gameOver ? clearBonus(tilesLeft) : 0;

  return {
    accepted: true,
    state: {
      ...state,
      cells,
      score: state.score + pointsEarned + bonus,
      tilesLeft,
    },
    poppedIndexes: group.indexes,
    pointsEarned,
    clearBonus: bonus,
    gameOver,
  };
}