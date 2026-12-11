import { applyAddNumbers, parseGameState } from '@local/number-game';
import { describe, expect, it } from 'vitest';
import { cellsFromRows } from '../../packages/number-game/src/test-support.js';

describe('CON-8 Number Game Rules to Stored Value Checks', () => {
  it('CON_8_number_rules_use_the_shared_checks_for_unknown_fields_and_whole_numbers', () => {
    const valid = {
      cells: cellsFromRows(['11........']),
      score: 0,
      stage: 1,
      difficulty: 'normal',
      addNumbersLeft: 5,
      hintsLeft: 3,
      reshuffleLeft: 0,
      randomState: 12345,
    };
    expect(parseGameState(valid)).toEqual(valid);
    expect(() => parseGameState({ ...valid, constructor: 'x' })).toThrow(/unknown field/);
    expect(() => parseGameState({ ...valid, score: 0.5 })).toThrow(/whole number/);
  });

  it('CON_8_accepts_an_added_numbers_state_and_rejects_a_broken_cell', () => {
    const state = {
      cells: cellsFromRows(['1234567891', '2345678912']),
      score: 0,
      stage: 1,
      difficulty: 'normal' as const,
      addNumbersLeft: 5,
      hintsLeft: 3,
      reshuffleLeft: 0,
      randomState: 12345,
    };
    const added = applyAddNumbers(state);
    if (!added.accepted) {
      throw new Error('The CON-8 Add Numbers state must be accepted by the rules');
    }
    expect(parseGameState(added.state)).toEqual(added.state);
    const brokenCells: unknown[] = [...added.state.cells];
    brokenCells[0] = 0;
    expect(() => parseGameState({ ...added.state, cells: brokenCells })).toThrow(/whole number/);
  });
});
