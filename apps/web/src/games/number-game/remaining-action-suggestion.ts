import type { GameState } from '@local/number-game';

/**
 * Returns the message that names the actions still available when no pair has line of sight, or
 * null when a pair exists or the game is over.
 */
export function remainingActionSuggestion(state: GameState): string | null {
  throw new Error(
    `remainingActionSuggestion is not implemented yet (${state.difficulty} stage ${String(state.stage)})`,
  );
}
