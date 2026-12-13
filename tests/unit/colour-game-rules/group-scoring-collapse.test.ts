import { describe, expect, it } from 'vitest';
import {
  collapseBoard,
  findTileGroup,
  groupPoints,
  clearBonus,
  type ColourId,
} from '@local/colour-game';
import { colourCellsFromRows } from '../../helpers/game-fixtures.js';

const EMPTY_ROWS: readonly string[] = [
  '..........',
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

describe('group', () => {
  it('group_finds_a_side_connected_group_in_every_direction_and_lists_every_reachable_tile_in_reading_order', () => {
    const cells = colourCellsFromRows([
      'RRB.......',
      'R.B.......',
      'RRB.......',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
    ]);
    expect(findTileGroup(cells, 0)).toEqual({
      colour: 'red',
      indexes: [0, 1, 10, 20, 21],
    });
    expect(findTileGroup(cells, 10)).toEqual({
      colour: 'red',
      indexes: [0, 1, 10, 20, 21],
    });
    expect(findTileGroup(cells, 2)).toEqual({ colour: 'blue', indexes: [2, 12, 22] });
  });

  it('group_stops_at_different_colours_and_diagonals_and_reports_a_one_tile_group', () => {
    const cells = colourCellsFromRows([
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
    ]);
    expect(findTileGroup(cells, 33)).toEqual({ colour: 'red', indexes: [33] });
    expect(findTileGroup(cells, 44)).toEqual({ colour: 'red', indexes: [44] });
  });

  it('group_returns_null_for_an_empty_cell_and_throws_for_an_index_outside_the_board', () => {
    const cells = colourCellsFromRows(EMPTY_ROWS);
    expect(findTileGroup(cells, 0)).toBeNull();
    for (const index of [-1, 100, 1.5]) {
      expect(() => findTileGroup(cells, index), String(index)).toThrow(RangeError);
    }
  });
});

describe('scoring', () => {
  it('scoring_awards_10_30_60_100_and_450_points_for_groups_of_2_3_4_5_and_10_tiles', () => {
    expect(groupPoints(2)).toBe(10);
    expect(groupPoints(3)).toBe(30);
    expect(groupPoints(4)).toBe(60);
    expect(groupPoints(5)).toBe(100);
    expect(groupPoints(10)).toBe(450);
    expect(groupPoints(0)).toBe(0);
    expect(groupPoints(1)).toBe(0);
  });

  it('scoring_awards_1000_600_and_100_clear_bonus_points_for_0_4_and_9_tiles_left_and_none_from_10', () => {
    expect(clearBonus(0)).toBe(1000);
    expect(clearBonus(4)).toBe(600);
    expect(clearBonus(9)).toBe(100);
    expect(clearBonus(10)).toBe(0);
    expect(clearBonus(12)).toBe(0);
    expect(clearBonus(100)).toBe(0);
  });

  it('scoring_throws_for_a_negative_or_fractional_group_count_and_bad_tiles_left', () => {
    for (const count of [-1, 1.5]) {
      expect(() => groupPoints(count), String(count)).toThrow(RangeError);
    }
    for (const tilesLeft of [-1, 1.5, 101]) {
      expect(() => clearBonus(tilesLeft), String(tilesLeft)).toThrow(RangeError);
    }
  });
});

describe('board collapse', () => {
  it('board_falls_remaining_tiles_in_each_column_to_the_bottom_without_changing_their_order', () => {
    const cells = colourCellsFromRows([
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '.R........',
      '.B........',
      '.B........',
      'GRBGYRBGYR',
    ]);
    const afterPop = [...cells];
    afterPop[71] = null;
    afterPop[81] = null;
    const collapsed = collapseBoard(afterPop, 10);
    expect(collapsed).toEqual(
      colourCellsFromRows([
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '.R........',
        'GRBGYRBGYR',
      ]),
    );
    expect(collapsed).toHaveLength(100);
  });

  it('board_closes_one_empty_column_and_moves_the_columns_to_its_right_left', () => {
    const afterPop = [
      ...colourCellsFromRows([
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..B.......',
        'GYBRGYRGYR',
      ]),
    ];
    afterPop[82] = null;
    afterPop[92] = null;
    const collapsed = collapseBoard(afterPop, 10);
    expect(collapsed).toEqual(
      colourCellsFromRows([
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        'GYRGYRGYR.',
      ]),
    );
    expect(collapsed).toHaveLength(100);
  });

  it('board_closes_several_empty_columns_in_the_same_pop_and_pads_the_right_edge', () => {
    const afterPop = [
      ...colourCellsFromRows([
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '...RR.....',
        'GYBBBBGYRG',
      ]),
    ];
    afterPop[92] = null;
    afterPop[93] = null;
    afterPop[94] = null;
    afterPop[95] = null;
    const collapsed = collapseBoard(afterPop, 10);
    expect(collapsed).toEqual(
      colourCellsFromRows([
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        'GYRRGYRG..',
      ]),
    );
    expect(collapsed).toHaveLength(100);
  });

  it('board_throws_for_a_cell_count_that_is_not_whole_rows_and_for_a_width_below_one', () => {
    const cells: readonly (ColourId | null)[] = Array.from({ length: 99 }, () => null);
    expect(() => collapseBoard(cells, 10)).toThrow(RangeError);
    expect(() => collapseBoard(cells, 0)).toThrow(RangeError);
    expect(() => collapseBoard(cells, -1)).toThrow(RangeError);
  });
});
