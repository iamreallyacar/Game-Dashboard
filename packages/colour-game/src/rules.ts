import { createRandomState } from '@local/seeded-random';
import {
  BOARD_CELL_COUNT,
  BOARD_WIDTH,
  collapseBoard,
  fillStartingBoard,
  findTileGroup,
  isGameOver,
  type CellIndex,
} from './board.js';
import { DIFFICULTY_PRESETS, type DifficultyId, type GameState } from './types.js';

export interface NewGameOptions {
  readonly difficulty: DifficultyId;
  readonly seed: number;
}

export type PopRefusalReason = 'cell-out-of-range' | 'empty-cell' | 'isolated-tile';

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

export interface ColourGameMove {
  readonly type: 'pop';
  readonly index: CellIndex;
}

export type MoveResult = PopResult;

export function groupPoints(tileCount: number): number {
  if (!Number.isInteger(tileCount) || tileCount < 0) {
    throw new RangeError(`A group needs a whole number of tiles, got ${String(tileCount)}`);
  }
  return tileCount < 2 ? 0 : 5 * tileCount * (tileCount - 1);
}

export function clearBonus(tilesLeft: number): number {
  if (!Number.isInteger(tilesLeft) || tilesLeft < 0 || tilesLeft > 100) {
    throw new RangeError(
      `Tiles left must be a whole number from 0 to 100, got ${String(tilesLeft)}`,
    );
  }
  return tilesLeft < 10 ? 100 * (10 - tilesLeft) : 0;
}

export function createGame(options: NewGameOptions): GameState {
  const board = fillStartingBoard(
    DIFFICULTY_PRESETS[options.difficulty].colours,
    createRandomState(options.seed),
  );
  return {
    cells: board.cells,
    score: 0,
    tilesLeft: BOARD_CELL_COUNT,
    difficulty: options.difficulty,
    randomState: board.randomState,
  };
}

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

  const remaining: GameState['cells'][number][] = [...state.cells];
  for (const poppedIndex of group.indexes) {
    remaining[poppedIndex] = null;
  }
  const cells = collapseBoard(remaining, BOARD_WIDTH);
  const tilesLeft = cells.filter((cell) => cell !== null).length;
  const pointsEarned = groupPoints(group.indexes.length);
  const gameOver = isGameOver({ cells });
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

export function applyMove(state: GameState, move: ColourGameMove): MoveResult {
  return applyPop(state, move.index);
}
