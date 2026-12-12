import { describe, expect, it } from 'vitest';
import { SUMMARY_DETAILS_UPGRADES, parseSummaryDetails } from '@local/colour-game';
import { colourGameServerModule } from '../../apps/server/src/games/colour-game.js';
import {
  BrokenStoredValueError,
  readStoredSummaryDetails,
} from '../../apps/server/src/games/read-stored-json.js';
import { colourStateFromRows } from '../helpers/m10.js';

const FOUR_LEFT_ROWS: readonly string[] = [
  'RBGYPP....',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
];

describe('CON-15 Game Server to Colour Game Rules M11', () => {
  it('CON_15_reads_a_finished_colour_game_summary_and_reports_broken_details', () => {
    const state = colourStateFromRows(FOUR_LEFT_ROWS, { score: 490 });
    const outcome = colourGameServerModule.applyMove(
      { stateJson: JSON.stringify(state), stateVersion: 1 },
      { type: 'pop', index: 4 },
    );
    if (!outcome.accepted) {
      throw new Error(`Expected the server to accept the pop, got ${outcome.reason}`);
    }
    expect(outcome.gameOver).toBe(true);
    expect(outcome.summary).toEqual({
      score: 1100,
      category: 'normal',
      details: { tilesLeft: 4 },
    });

    const read = (detailsJson: string, detailsVersion: number) =>
      readStoredSummaryDetails(
        { detailsJson, detailsVersion },
        SUMMARY_DETAILS_UPGRADES,
        parseSummaryDetails,
      );
    expect(read('{"tilesLeft":4}', 1)).toEqual({ tilesLeft: 4 });
    expect(() => read('{"tilesLeft":4}', 2)).toThrow(BrokenStoredValueError);
    expect(() => read('{"tilesLeft":4,"extra":true}', 1)).toThrow(BrokenStoredValueError);
  });
});
