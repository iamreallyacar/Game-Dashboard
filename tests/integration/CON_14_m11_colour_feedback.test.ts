import { describe, expect, it } from 'vitest';
import { findTileGroup, groupPoints, summarizeGame } from '@local/colour-game';
import { describeColourGameDetails } from '../../apps/web/src/games/colour-game/describe-colour-game-details.js';
import { colourStateFromRows } from '../helpers/m10.js';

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

describe('CON-14 Web App to Colour Game Rules M11', () => {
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
