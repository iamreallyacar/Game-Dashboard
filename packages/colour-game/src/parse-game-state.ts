import type { GameState } from './game-state.js';

export class InvalidGameStateError extends Error {
  override readonly name = 'InvalidGameStateError';
}

export function parseGameState(stored: unknown): GameState {
  throw new Error(`Colour Game state parsing is not implemented yet for ${JSON.stringify(stored)}`);
}
