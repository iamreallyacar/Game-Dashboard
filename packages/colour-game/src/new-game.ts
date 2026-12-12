import type { DifficultyId } from './difficulty.js';
import type { GameState } from './game-state.js';

export interface NewGameOptions {
  readonly difficulty: DifficultyId;
  readonly seed: number;
}

export function createGame(options: NewGameOptions): GameState {
  throw new Error(
    `The Colour Game starting board is not implemented yet for ${options.difficulty} seed ${String(options.seed)}`,
  );
}
