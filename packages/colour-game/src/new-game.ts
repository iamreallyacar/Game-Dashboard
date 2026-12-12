import { createRandomState } from '@local/seeded-random';
import { DIFFICULTY_PRESETS, type DifficultyId } from './difficulty.js';
import type { GameState } from './game-state.js';
import { BOARD_CELL_COUNT } from './board.js';
import { fillStartingBoard } from './starting-board.js';

export interface NewGameOptions {
  readonly difficulty: DifficultyId;
  readonly seed: number;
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
