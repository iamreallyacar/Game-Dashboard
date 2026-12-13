import { isStuck, type GameState } from '@local/number-game';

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
