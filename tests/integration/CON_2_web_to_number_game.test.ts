import { applyAddNumbers, type GameState } from '@local/number-game';
import { tapCell } from '../../apps/web/src/games/number-game/tap-cell.js';
import { cellsFromRows } from '../../packages/number-game/src/test-support.js';
import { describe, expect, it } from 'vitest';
import { numberGameBrowserModule } from '../../apps/web/src/games/number-game/number-game-module.js';

describe('CON-2 Web App to Number Game Rules', () => {
  it('CON_2_web_uses_the_number_rules_for_labels_details_and_the_lazy_screen', async () => {
    expect(numberGameBrowserModule.categories.map((category) => category.label)).toEqual([
      'Easy',
      'Normal',
      'Hard',
    ]);
    expect(numberGameBrowserModule.describeDetails({ stage: 6, difficulty: 'normal' })).toEqual([
      { label: 'Stage', value: '6' },
      { label: 'Difficulty', value: 'Normal' },
    ]);
    expect(await numberGameBrowserModule.loadPlayScreen()).toBeTypeOf('function');
  });

  it('CON_2_web_taps_and_add_numbers_use_the_real_number_rules', () => {
    const state: GameState = {
      cells: cellsFromRows(['3..7....1.']),
      score: 0,
      stage: 1,
      difficulty: 'normal',
      addNumbersLeft: 5,
      hintsLeft: 3,
      reshuffleLeft: 0,
      randomState: 12345,
    };
    const outcome = tapCell(state, 0, 3);
    expect(outcome.kind).toBe('matched');
    if (outcome.kind === 'matched') {
      expect(outcome.match.state.score).toBe(10);
      expect(outcome.match.state.cells[0]).toBeNull();
    }
    const addNumbers = applyAddNumbers({
      ...state,
      cells: cellsFromRows(['1234567891', '2345678912']),
    });
    expect(addNumbers.accepted).toBe(true);
    if (addNumbers.accepted) {
      expect(addNumbers.state.addNumbersLeft).toBe(4);
      expect(addNumbers.state.cells).toHaveLength(30);
    }
  });
});
