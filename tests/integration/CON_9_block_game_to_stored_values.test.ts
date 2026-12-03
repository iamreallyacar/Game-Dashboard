import { parseGameState } from '@local/block-game';
import { describe, expect, it } from 'vitest';
import { cellsFromRows, CHECKERBOARD_ROWS } from '../../packages/block-game/src/test-support.js';

describe('CON-9 Block Game Rules to Stored Value Checks', () => {
  it('CON_9_block_rules_use_the_shared_checks_for_unknown_fields_and_whole_numbers', () => {
    const valid = {
      cells: cellsFromRows(CHECKERBOARD_ROWS),
      slots: ['single', 'square-2', 'line-3-horizontal'],
      score: 0,
      streak: 0,
      linesCleared: 0,
      shapesPlaced: 0,
      randomState: 12345,
    };
    expect(parseGameState(valid)).toEqual(valid);
    expect(() => parseGameState({ ...valid, constructor: 'x' })).toThrow(/unknown field/);
    expect(() => parseGameState({ ...valid, score: 0.5 })).toThrow(/whole number/);
  });
});
