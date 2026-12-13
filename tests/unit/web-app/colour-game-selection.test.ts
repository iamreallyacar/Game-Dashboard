import { describe, expect, it } from 'vitest';
import {
  selectTile,
  type PopEffect,
} from '../../../apps/web/src/games/colour-game/colour-game-selection.js';
import { colourStateFromRows } from '../../helpers/game-fixtures.js';

const TWO_GROUPS_ROWS: readonly string[] = [
  'GG.BB.....',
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

describe('colour-game-selection', () => {
  it('colour-game-selection_highlights_a_whole_group_on_the_first_selection_without_a_move', () => {
    const state = colourStateFromRows(SELECTION_ROWS);
    expect(selectTile(state, null, 21)).toEqual({
      kind: 'highlighted',
      group: { colour: 'red', indexes: [21, 22] },
      points: 10,
    });
    expect(selectTile(state, [21, 22], 21)).toEqual({
      kind: 'popped',
      group: { colour: 'red', indexes: [21, 22] },
      points: 10,
      move: { type: 'pop', index: 21 },
    });
    expect(selectTile(state, [21, 22], 22)).toEqual({
      kind: 'popped',
      group: { colour: 'red', indexes: [21, 22] },
      points: 10,
      move: { type: 'pop', index: 22 },
    });
  });

  it('colour-game-selection_moves_the_highlight_clears_an_empty_cell_and_refuses_an_isolated_tile', () => {
    const state = colourStateFromRows(TWO_GROUPS_ROWS);
    expect(selectTile(state, null, 0)).toEqual({
      kind: 'highlighted',
      group: { colour: 'green', indexes: [0, 1] },
      points: 10,
    });
    expect(selectTile(state, [0, 1], 3)).toEqual({
      kind: 'highlighted',
      group: { colour: 'blue', indexes: [3, 4] },
      points: 10,
    });
    expect(selectTile(state, [3, 4], 2)).toEqual({ kind: 'cleared' });

    const isolatedRows = TWO_GROUPS_ROWS.map((row, index) => (index === 4 ? `....Y.....` : row));
    expect(selectTile(colourStateFromRows(isolatedRows), [0, 1], 44)).toEqual({
      kind: 'refused',
      reason: 'isolated-tile',
      index: 44,
    });
  });

  it('colour-game-selection_refuses_a_tile_that_only_touches_a_match_diagonally', () => {
    const diagonalRows: readonly string[] = [
      '..........',
      '..........',
      '..........',
      '...R......',
      '....R.....',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
    ];
    const state = colourStateFromRows(diagonalRows);
    expect(selectTile(state, null, 33)).toEqual({
      kind: 'refused',
      reason: 'isolated-tile',
      index: 33,
    });
    expect(selectTile(state, null, 44)).toEqual({
      kind: 'refused',
      reason: 'isolated-tile',
      index: 44,
    });
  });

  it('colour-game-selection_throws_for_an_index_outside_the_board', () => {
    const state = colourStateFromRows(SELECTION_ROWS);
    for (const index of [-1, 100, 1.5]) {
      expect(() => selectTile(state, null, index), String(index)).toThrow(RangeError);
    }
  });
});

describe('pop-effect', () => {
  it('pop-effect_carries_the_clear_bonus_and_the_chinese_cheer_words', () => {
    const effect: PopEffect = {
      id: 7,
      poppedCells: [
        { row: 2, column: 1 },
        { row: 2, column: 2 },
      ],
      pointsAt: { row: 1, column: 1 },
      pointsEarned: 10,
      clearBonus: 600,
      cheerWords: '發',
    };
    expect(effect.clearBonus).toBe(600);
    expect(effect.cheerWords).toBe('發');
  });

  it('pop-effect_carries_null_words_when_no_cheer_plays', () => {
    const effect: PopEffect = {
      id: 8,
      poppedCells: [{ row: 5, column: 5 }],
      pointsAt: { row: 4, column: 5 },
      pointsEarned: 100,
      clearBonus: 0,
      cheerWords: null,
    };
    expect(effect.clearBonus).toBe(0);
    expect(effect.cheerWords).toBeNull();
  });
});
