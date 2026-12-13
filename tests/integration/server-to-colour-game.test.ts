import {
  applyPop,
  createGame,
  parseSummaryDetails,
  SUMMARY_DETAILS_UPGRADES,
  summarizeGame,
  type GameState,
} from '@local/colour-game';
import { describe, expect, it } from 'vitest';
import { colourGameServerModule } from '../../apps/server/src/games/colour-game.js';
import {
  BrokenStoredValueError,
  readStoredSummaryDetails,
} from '../../apps/server/src/games/stored-format.js';
import { colourStateFromRows } from '../helpers/game-fixtures.js';

const SELECTION_ROWS: readonly string[] = [
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'BRRYRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
];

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

describe('CON-15 Game Server to Colour Game Rules', () => {
  it('CON_15_creates_the_same_state_and_summary_as_the_colour_game_rules', () => {
    const started = colourGameServerModule.startGame({ difficulty: 'hard' }, 777);
    expect(started.state).toEqual(createGame({ difficulty: 'hard', seed: 777 }));
    expect(started.storedState.stateVersion).toBe(1);
    expect(colourGameServerModule.summarize(started.storedState)).toEqual(
      summarizeGame(started.state as GameState),
    );
  });

  it('CON_15_applies_the_same_pop_as_the_rules_and_stores_its_state_and_summary', () => {
    const state = colourStateFromRows(SELECTION_ROWS);
    const stored = { stateJson: JSON.stringify(state), stateVersion: 1 };

    const serverOutcome = colourGameServerModule.applyMove(stored, { type: 'pop', index: 21 });
    if (!serverOutcome.accepted) {
      throw new Error(`Expected the server to accept the pop, got ${serverOutcome.reason}`);
    }
    const rulesOutcome = applyPop(state, 21);
    if (!rulesOutcome.accepted) {
      throw new Error(`Expected the rules to accept the pop, got ${rulesOutcome.reason}`);
    }

    expect(JSON.parse(serverOutcome.storedState.stateJson)).toEqual(rulesOutcome.state);
    expect(serverOutcome.storedState.stateVersion).toBe(1);
    expect(serverOutcome.summary).toEqual(summarizeGame(rulesOutcome.state));
    expect(serverOutcome.gameOver).toBe(rulesOutcome.gameOver);
  });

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
