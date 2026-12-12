import { describe, expect, it } from 'vitest';
import {
  applyPop,
  findTileGroup,
  groupPoints,
  parseGameState,
  summarizeGame,
} from '@local/colour-game';
import { selectTile } from '../../apps/web/src/games/colour-game/colour-game-selection.js';
import { colourGameBrowserModule } from '../../apps/web/src/games/colour-game/colour-game-module.js';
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

describe('CON-14 Web App to Colour Game Rules', () => {
  it('CON_14_selects_the_rules_group_and_formats_the_popped_state_for_the_browser', () => {
    const state = colourStateFromRows(SELECTION_ROWS);
    const highlighted = selectTile(state, null, 21);
    if (highlighted.kind !== 'highlighted') {
      throw new Error(`Expected a highlight, got ${highlighted.kind}`);
    }
    const rulesGroup = findTileGroup(state.cells, 21);
    expect(highlighted.group).toEqual(rulesGroup);
    expect(highlighted.points).toBe(groupPoints(2));

    const popped = selectTile(state, highlighted.group.indexes, 22);
    if (popped.kind !== 'popped') {
      throw new Error(`Expected a pop, got ${popped.kind}`);
    }
    const rulesPop = applyPop(state, 22);
    if (!rulesPop.accepted) {
      throw new Error(`Expected the rules to accept the pop, got ${rulesPop.reason}`);
    }
    expect(popped.move).toEqual({ type: 'pop', index: 22 });

    const saved = JSON.parse(JSON.stringify(rulesPop.state)) as unknown;
    const read = parseGameState(saved);
    const summary = summarizeGame(read);
    expect(summary).toEqual({ score: 10, category: 'normal', details: { tilesLeft: 98 } });
    expect(colourGameBrowserModule.describeDetails(summary.details, summary.category)).toEqual([
      { label: 'Tiles left', value: '98' },
      { label: 'Difficulty', value: 'Normal' },
    ]);
  });
});
