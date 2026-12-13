import { parseGameState as parseBlockGameState } from '@local/block-game';
import {
  InvalidGameStateError,
  InvalidSummaryDetailsError,
  parseGameState as parseColourGameState,
  parseSummaryDetails as parseColourSummaryDetails,
} from '@local/colour-game';
import { applyAddNumbers, parseGameState as parseNumberGameState } from '@local/number-game';
import { describe, expect, it } from 'vitest';
import {
  cellsFromRows as blockCellsFromRows,
  CHECKERBOARD_ROWS,
} from '../../packages/block-game/src/test-support.js';
import { cellsFromRows as numberCellsFromRows } from '../../packages/number-game/src/test-support.js';
import { colourCellsFromRows } from '../helpers/game-fixtures.js';

const POPPED_COLOUR_ROWS: readonly string[] = [
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'B..YRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
];

describe('CON-8, CON-9, CON-16 Game Rules to Stored Value Checks', () => {
  it('CON_8_number_rules_use_the_shared_checks_for_unknown_fields_and_whole_numbers', () => {
    const valid = {
      cells: numberCellsFromRows(['11........']),
      score: 0,
      stage: 1,
      difficulty: 'normal',
      addNumbersLeft: 5,
      hintsLeft: 3,
      reshuffleLeft: 0,
      randomState: 12345,
    };
    expect(parseNumberGameState(valid)).toEqual(valid);
    expect(() => parseNumberGameState({ ...valid, constructor: 'x' })).toThrow(/unknown field/);
    expect(() => parseNumberGameState({ ...valid, score: 0.5 })).toThrow(/whole number/);
  });

  it('CON_8_accepts_an_added_numbers_state_and_rejects_a_broken_cell', () => {
    const state = {
      cells: numberCellsFromRows(['1234567891', '2345678912']),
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
    expect(parseNumberGameState(added.state)).toEqual(added.state);
    const brokenCells: unknown[] = [...added.state.cells];
    brokenCells[0] = 0;
    expect(() => parseNumberGameState({ ...added.state, cells: brokenCells })).toThrow(
      /whole number/,
    );
  });

  it('CON_9_block_rules_use_the_shared_checks_for_unknown_fields_and_whole_numbers', () => {
    const valid = {
      cells: blockCellsFromRows(CHECKERBOARD_ROWS),
      slots: ['single', 'square-2', 'line-3-horizontal'],
      score: 0,
      streak: 0,
      linesCleared: 0,
      shapesPlaced: 0,
      randomState: 12345,
    };
    expect(parseBlockGameState(valid)).toEqual(valid);
    expect(() => parseBlockGameState({ ...valid, constructor: 'x' })).toThrow(/unknown field/);
    expect(() => parseBlockGameState({ ...valid, score: 0.5 })).toThrow(/whole number/);
  });

  it('CON_16_checks_a_popped_board_and_reports_the_first_stored_value_problem', () => {
    const valid = {
      cells: colourCellsFromRows(POPPED_COLOUR_ROWS),
      score: 10,
      tilesLeft: 98,
      difficulty: 'normal',
      randomState: 12345,
    };
    expect(parseColourGameState(valid)).toEqual(valid);

    expect(() => parseColourGameState({ ...valid, extra: true })).toThrow(InvalidGameStateError);
    expect(() => parseColourGameState({ ...valid, cells: valid.cells.slice(1) })).toThrow(
      InvalidGameStateError,
    );
    expect(() =>
      parseColourGameState({ ...valid, cells: ['orange', ...valid.cells.slice(1)] }),
    ).toThrow(InvalidGameStateError);
    expect(() => parseColourGameState({ ...valid, cells: [7, ...valid.cells.slice(1)] })).toThrow(
      InvalidGameStateError,
    );
    expect(() => parseColourGameState({ ...valid, tilesLeft: 97 })).toThrow(InvalidGameStateError);
    expect(() => parseColourSummaryDetails({ tilesLeft: 4, extra: true })).toThrow(
      InvalidSummaryDetailsError,
    );
  });
});
