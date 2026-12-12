import { describe, expect, it } from 'vitest';
import {
  InvalidGameStateError,
  InvalidSummaryDetailsError,
  parseGameState,
  parseSummaryDetails,
  type GameState,
} from '@local/colour-game';
import { findUnknownField, isWholeNumberAtLeast, readStoredFields } from '@local/stored-values';

const VALID_STATE: GameState = {
  cells: Array.from({ length: 100 }, () => 'red'),
  score: 0,
  tilesLeft: 100,
  difficulty: 'normal',
  randomState: 12345,
};

describe('CON-16 Colour Game Rules to Stored Value Checks', () => {
  it('CON_16_reports_the_first_stored_value_problem_from_the_shared_checks', () => {
    const fields = readStoredFields({ tilesLeft: 4 });
    expect(fields?.get('tilesLeft')).toBe(4);
    expect(findUnknownField(fields ?? new Map(), ['tilesLeft'])).toBeNull();
    expect(isWholeNumberAtLeast(4, 0)).toBe(true);

    expect(() => parseGameState({ ...VALID_STATE, extra: true })).toThrow(InvalidGameStateError);
    expect(() => parseGameState({ ...VALID_STATE, cells: [] })).toThrow(InvalidGameStateError);
    expect(() => parseSummaryDetails({ tilesLeft: 4, extra: true })).toThrow(
      InvalidSummaryDetailsError,
    );
    expect(() => parseSummaryDetails({ tilesLeft: 1.5 })).toThrow(InvalidSummaryDetailsError);
  });
});
