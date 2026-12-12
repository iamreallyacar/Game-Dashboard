import { describe, expect, it } from 'vitest';
import { InvalidSummaryDetailsError, parseSummaryDetails } from '@local/colour-game';

describe('CON-16 Colour Game Rules to Stored Value Checks M11', () => {
  it('CON_16_accepts_only_exact_whole_tiles_left_details_from_zero_to_one_hundred', () => {
    expect(parseSummaryDetails({ tilesLeft: 4 })).toEqual({ tilesLeft: 4 });
    expect(parseSummaryDetails({ tilesLeft: 0 })).toEqual({ tilesLeft: 0 });
    expect(parseSummaryDetails({ tilesLeft: 100 })).toEqual({ tilesLeft: 100 });

    for (const details of [
      { tilesLeft: 4, extra: true },
      { tilesLeft: 'four' },
      { tilesLeft: -1 },
      { tilesLeft: 101 },
      { tilesLeft: 4.5 },
      {},
    ]) {
      expect(() => parseSummaryDetails(details)).toThrow(InvalidSummaryDetailsError);
    }
  });
});
