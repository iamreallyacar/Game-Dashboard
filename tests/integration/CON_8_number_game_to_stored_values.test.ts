import { parseGameState } from '@local/number-game';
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
      randomState: 12345,
    };
    expect(parseGameState(valid)).toEqual(valid);
    expect(() => parseGameState({ ...valid, constructor: 'x' })).toThrow(/unknown field/);
    expect(() => parseGameState({ ...valid, score: 0.5 })).toThrow(/whole number/);
  });
});
