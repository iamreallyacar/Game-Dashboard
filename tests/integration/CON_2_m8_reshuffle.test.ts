import { BOARD_WIDTH, type GameState } from '@local/number-game';
import { remainingActionSuggestion } from '../../apps/web/src/games/number-game/remaining-action-suggestion.js';
import { cellsFromRows, makeTestState } from '../../packages/number-game/src/test-support.js';
import { describe, expect, it } from 'vitest';

function state(overrides: Partial<GameState> = {}): GameState {
  return makeTestState({
    cells: cellsFromRows(['1212121212', '3434343434']),
    reshuffleLeft: 1,
    ...overrides,
  });
}

describe('CON-2 Web App to Number Game Rules for Reshuffle', () => {
  it('CON_2_web_suggestion_reads_the_real_rules_for_the_remaining_actions', () => {
    expect(remainingActionSuggestion(state({ addNumbersLeft: 2, reshuffleLeft: 1 }))).toBe(
      'No pairs can see each other. Press Add Numbers or Reshuffle.',
    );
    expect(remainingActionSuggestion(state({ addNumbersLeft: 0, reshuffleLeft: 1 }))).toBe(
      'No pairs can see each other. Press Reshuffle.',
    );
    expect(remainingActionSuggestion(state({ addNumbersLeft: 2, reshuffleLeft: 0 }))).toBe(
      'No pairs can see each other. Press Add Numbers.',
    );
    expect(remainingActionSuggestion(state({ addNumbersLeft: 0, reshuffleLeft: 0 }))).toBeNull();
    expect(state().cells.length).toBeGreaterThanOrEqual(BOARD_WIDTH);
  });
});
