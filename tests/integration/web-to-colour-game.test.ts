import {
  applyPop,
  createGame,
  DIFFICULTY_IDS,
  findTileGroup,
  groupPoints,
  parseGameState,
  summarizeGame,
} from '@local/colour-game';
import { describe, expect, it } from 'vitest';
import {
  colourGameBrowserModule,
  describeColourGameDetails,
} from '../../apps/web/src/games/colour-game/colour-game-module.js';
import { selectTile } from '../../apps/web/src/games/colour-game/colour-game-selection.js';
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

const FIVE_GROUP_ROWS: readonly string[] = [
  'RRRRR.....',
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

const ZERO_LEFT_ROWS: readonly string[] = Array.from({ length: 10 }, () => '..........');

describe('CON-14 Web App to Colour Game Rules', () => {
  it('CON_14_reads_a_new_colour_game_state_and_formats_its_summary_details', () => {
    const state = createGame({ difficulty: 'normal', seed: 4242 });
    const summary = summarizeGame(state);
    expect(summary).toEqual({
      score: 0,
      category: 'normal',
      details: { tilesLeft: 100 },
    });
    expect(colourGameBrowserModule.describeDetails(summary.details, summary.category)).toEqual([
      { label: 'Tiles left', value: '100' },
      { label: 'Difficulty', value: 'Normal' },
    ]);
    expect(colourGameBrowserModule.categories.map((category) => category.id)).toEqual(
      DIFFICULTY_IDS,
    );
  });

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

  it('CON_14_previews_a_five_tile_group_and_formats_a_cleared_board_summary', () => {
    const state = colourStateFromRows(FIVE_GROUP_ROWS);
    const group = findTileGroup(state.cells, 0);
    expect(group?.indexes).toHaveLength(5);
    expect(groupPoints(5)).toBe(100);

    const summary = summarizeGame(colourStateFromRows(ZERO_LEFT_ROWS));
    expect(summary).toEqual({ score: 0, category: 'normal', details: { tilesLeft: 0 } });
    expect(describeColourGameDetails(summary.details, summary.category)).toEqual([
      { label: 'Tiles left', value: 'board cleared' },
      { label: 'Difficulty', value: 'Normal' },
    ]);
  });
});
