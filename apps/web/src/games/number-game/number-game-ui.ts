import { isStuck, type GameState, type MatchRefusal } from '@local/number-game';
import type { BoardPosition } from '../board-position.js';

export function numberPopUpRiseCells(row: number): number {
  if (row <= 0) {
    return 0.15;
  }
  if (row === 1) {
    return 1;
  }
  return 1.5;
}

export interface MatchEffect {
  readonly id: number;
  readonly firstCell: BoardPosition;
  readonly secondCell: BoardPosition;
  readonly pointsEarned: number;
  readonly cheerWords: string | null;
  readonly curseWords?: string | null;
}

export const MATCH_REFUSAL_MESSAGES: Readonly<Record<MatchRefusal, string>> = {
  'not-a-pair': 'Those numbers are not equal and do not add up to 10',
  'no-line-of-sight': 'Those numbers cannot see each other',
  'empty-cell': 'That cell is empty',
  'same-cell': 'Pick two different numbers',
  'cell-out-of-range': 'That cell is not on the board',
};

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
