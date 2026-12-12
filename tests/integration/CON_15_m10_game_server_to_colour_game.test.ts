import { describe, expect, it } from 'vitest';
import { applyPop, summarizeGame } from '@local/colour-game';
import { colourGameServerModule } from '../../apps/server/src/games/colour-game.js';
import { colourStateFromRows } from '../helpers/m10.js';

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

describe('CON-15 Game Server to Colour Game Rules', () => {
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
});
