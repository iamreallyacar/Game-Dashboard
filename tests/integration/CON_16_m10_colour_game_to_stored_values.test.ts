import { describe, expect, it } from 'vitest';
import {
  InvalidGameStateError,
  InvalidSummaryDetailsError,
  parseGameState,
  parseSummaryDetails,
} from '@local/colour-game';
import { colourCellsFromRows } from '../helpers/m10.js';

const POPPED_ROWS: readonly string[] = [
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

describe('CON-16 Colour Game Rules to Stored Value Checks', () => {
  it('CON_16_checks_a_popped_board_and_reports_the_first_stored_value_problem', () => {
    const valid = {
      cells: colourCellsFromRows(POPPED_ROWS),
      score: 10,
      tilesLeft: 98,
      difficulty: 'normal',
      randomState: 12345,
    };
    expect(parseGameState(valid)).toEqual(valid);

    expect(() => parseGameState({ ...valid, extra: true })).toThrow(InvalidGameStateError);
    expect(() => parseGameState({ ...valid, cells: valid.cells.slice(1) })).toThrow(
      InvalidGameStateError,
    );
    expect(() => parseGameState({ ...valid, cells: ['orange', ...valid.cells.slice(1)] })).toThrow(
      InvalidGameStateError,
    );
    expect(() => parseGameState({ ...valid, cells: [7, ...valid.cells.slice(1)] })).toThrow(
      InvalidGameStateError,
    );
    expect(() => parseGameState({ ...valid, tilesLeft: 97 })).toThrow(InvalidGameStateError);
    expect(() => parseSummaryDetails({ tilesLeft: 4, extra: true })).toThrow(
      InvalidSummaryDetailsError,
    );
  });
});
