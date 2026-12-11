import { applyAddNumbers, applyMatch, createGame, type GameState } from '@local/number-game';
import { cellsFromRows } from '../../packages/number-game/src/test-support.js';
import { describe, expect, it } from 'vitest';

describe('CON-10 Number Game Rules to Seeded Random', () => {
  it('CON_10_number_rules_produce_the_same_board_and_state_for_the_same_seed', () => {
    const first = createGame({ difficulty: 'normal', seed: 12345 });
    const second = createGame({ difficulty: 'normal', seed: 12345 });
    const other = createGame({ difficulty: 'normal', seed: 12346 });
    expect(second).toEqual(first);
    expect(other.cells).not.toEqual(first.cells);
    expect(typeof first.randomState).toBe('number');
    expect(first.randomState).toBeGreaterThanOrEqual(0);
    expect(first.randomState).toBeLessThanOrEqual(4294967295);
  });

  it('CON_10_add_numbers_and_stage_clears_draw_the_same_values_from_the_same_state', () => {
    const first = createGame({ difficulty: 'normal', seed: 12345 });
    const second = createGame({ difficulty: 'normal', seed: 12345 });
    expect(applyAddNumbers(first)).toEqual(applyAddNumbers(second));

    const state: GameState = {
      cells: cellsFromRows(['11........']),
      score: 0,
      stage: 1,
      difficulty: 'normal',
      addNumbersLeft: 5,
      hintsLeft: 3,
      reshuffleLeft: 0,
      randomState: 12345,
    };
    const cleared = applyMatch(state, 0, 1);
    const clearedAgain = applyMatch(state, 0, 1);
    expect(cleared).toEqual(clearedAgain);
    expect(cleared.accepted).toBe(true);
    if (cleared.accepted) {
      expect(cleared.state.stage).toBe(2);
    }
  });
});
