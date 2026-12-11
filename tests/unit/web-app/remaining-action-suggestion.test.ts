import type { GameState } from '@local/number-game';
import { describe, expect, it } from 'vitest';
import { remainingActionSuggestion } from '../../../apps/web/src/games/number-game/remaining-action-suggestion.js';
import { cellsFromRows, makeTestState } from '../../../packages/number-game/src/test-support.js';

const NO_PAIR_ROWS = ['1212121212', '3434343434'];

function state(overrides: Partial<GameState> = {}): GameState {
  return makeTestState({ cells: cellsFromRows(NO_PAIR_ROWS), reshuffleLeft: 1, ...overrides });
}

describe('remaining-action-suggestion', () => {
  it('remaining-action-suggestion_names_each_action_that_still_has_a_use_and_returns_null_otherwise', () => {
    expect(remainingActionSuggestion(state({ addNumbersLeft: 2, reshuffleLeft: 1 }))).toBe(
      'No pairs can see each other. Press Add Numbers or Reshuffle.',
    );
    expect(remainingActionSuggestion(state({ addNumbersLeft: 2, reshuffleLeft: 0 }))).toBe(
      'No pairs can see each other. Press Add Numbers.',
    );
    expect(remainingActionSuggestion(state({ addNumbersLeft: 0, reshuffleLeft: 1 }))).toBe(
      'No pairs can see each other. Press Reshuffle.',
    );
    expect(
      remainingActionSuggestion(
        state({ cells: cellsFromRows(['55........']), addNumbersLeft: 2, reshuffleLeft: 1 }),
      ),
    ).toBeNull();
    expect(remainingActionSuggestion(state({ addNumbersLeft: 0, reshuffleLeft: 0 }))).toBeNull();
  });
});
