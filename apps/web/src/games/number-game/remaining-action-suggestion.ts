import { isStuck, type GameState } from '@local/number-game';

/**
 * Returns the message that names the actions still available when no pair has line of sight, or
 * null when a pair exists or the game is over.
 */
export function remainingActionSuggestion(state: GameState): string | null {
  if (!isStuck(state)) {
    return null;
  }
  const remainingActions: string[] = [];
  if (state.addNumbersLeft > 0) {
    remainingActions.push('Add Numbers');
  }
  if (state.reshuffleLeft > 0) {
    remainingActions.push('Reshuffle');
  }
  return `No pairs can see each other. Press ${remainingActions.join(' or ')}.`;
}
