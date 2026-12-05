import { columnOf, rowOf } from '@local/number-game';
import type { Cell } from '@local/number-game';
import {
  clearPair,
  countNumbers,
  digitsOnBoard,
  padToFullRows,
  removeEmptyRows,
} from '../../../packages/number-game/src/board.js';
import { findAllValidPairs, findValidPair } from '../../../packages/number-game/src/find-pair.js';
import {
  findForwardVisibleCells,
  hasLineOfSight,
} from '../../../packages/number-game/src/line-of-sight.js';
import {
  isPair,
  pairGroupsWithOddCount,
  pairPartners,
} from '../../../packages/number-game/src/pair.js';
import {
  EMPTY_ROW_POINTS,
  MATCH_POINTS,
  stageClearBonus,
} from '../../../packages/number-game/src/scoring.js';
import { cellsFromRows } from '../../../packages/number-game/src/test-support.js';
import { describe, expect, it } from 'vitest';

describe('board', () => {
  it('board_reads_rows_and_columns_counts_numbers_lists_digits_pads_a_part_row_and_removes_only_empty_rows', () => {
    expect(rowOf(0, 10)).toBe(0);
    expect(columnOf(0, 10)).toBe(0);
    expect(rowOf(9, 10)).toBe(0);
    expect(columnOf(9, 10)).toBe(9);
    expect(rowOf(10, 10)).toBe(1);
    expect(columnOf(10, 10)).toBe(0);

    const cells = cellsFromRows(['1.3...7..9']);
    expect(countNumbers(cells)).toBe(4);
    expect(digitsOnBoard(cells)).toEqual([1, 3, 7, 9]);
    expect(padToFullRows([1, 2, 3], 5)).toEqual([1, 2, 3, null, null]);
    expect(padToFullRows([1, 2, 3, 4, 5], 5)).toEqual([1, 2, 3, 4, 5]);
    expect(removeEmptyRows(cellsFromRows(['1..', '...', '2..']), 3)).toEqual({
      cells: cellsFromRows(['1..', '2..']),
      removedRowCount: 1,
    });
    expect(removeEmptyRows(cellsFromRows(['1.', '.4']), 2)).toEqual({
      cells: cellsFromRows(['1.', '.4']),
      removedRowCount: 0,
    });
    expect(clearPair(cellsFromRows(['12', '34']), 2, 0, 3)).toEqual({
      cells: cellsFromRows(['.2', '3.']),
      removedRowCount: 0,
    });
  });

  it('pair_pairs_equal_digits_and_digits_that_add_up_to_ten_and_finds_odd_groups', () => {
    expect(isPair(4, 4)).toBe(true);
    expect(isPair(3, 7)).toBe(true);
    expect(isPair(5, 5)).toBe(true);
    expect(isPair(5, 6)).toBe(false);
    expect(pairPartners(3)).toEqual([3, 7]);
    expect(pairPartners(5)).toEqual([5]);
    expect(pairGroupsWithOddCount(cellsFromRows(['1928374655']))).toEqual([]);
    expect(pairGroupsWithOddCount(cellsFromRows(['786668....']))).toEqual([
      [3, 7],
      [4, 6],
    ]);
  });

  it('line-of-sight_finds_a_row_column_diagonal_and_reading_order_pair_and_stops_at_the_edge', () => {
    expect(hasLineOfSight(cellsFromRows(['3...7']), 5, 0, 4)).toBe(true);
    expect(hasLineOfSight(cellsFromRows(['3.2.7']), 5, 0, 4)).toBe(false);

    const column = cellsFromRows(['3.........', '..........', '..........', '7.........']);
    expect(hasLineOfSight(column, 10, 0, 30)).toBe(true);

    const diagonal = cellsFromRows(['4..', '...', '..1']);
    expect(hasLineOfSight(diagonal, 3, 0, 8)).toBe(true);
    expect(hasLineOfSight(cellsFromRows(['4..', '.5.', '..8']), 3, 0, 8)).toBe(false);

    const readingOrder = cellsFromRows(['1111113...', '.7........']);
    expect(hasLineOfSight(readingOrder, 10, 6, 11)).toBe(true);
    expect(hasLineOfSight(cellsFromRows(['1111113.1.', '.7........']), 10, 6, 11)).toBe(false);

    // A diagonal that would leave the board stops at the edge and never wraps to the next row.
    const noWrap = cellsFromRows(['.........3', '..1.......', '.7........']);
    expect(hasLineOfSight(noWrap, 10, 9, 21)).toBe(false);
    const forward: readonly Cell[] = [3, null, 7];
    expect(findForwardVisibleCells(forward, 3, 0)).toEqual([2]);
  });

  it('line-of-sight_lists_the_visible_pairs_in_reading_order_and_stops_at_the_first_blocker', () => {
    const cells = cellsFromRows(['3..7.....1']);
    expect(findValidPair(cells, 10)).toEqual({ firstIndex: 0, secondIndex: 3 });
    expect(findAllValidPairs(cells, 10)).toEqual([{ firstIndex: 0, secondIndex: 3 }]);
    expect(findValidPair(cellsFromRows(['3.2.7.....']), 10)).toBeNull();
  });

  it('scoring_awards_ten_for_a_pair_fifty_for_each_empty_row_and_five_hundred_per_cleared_stage', () => {
    expect(MATCH_POINTS).toBe(10);
    expect(EMPTY_ROW_POINTS).toBe(50);
    expect(stageClearBonus(1)).toBe(500);
    expect(stageClearBonus(4)).toBe(2000);
    expect(stageClearBonus(7)).toBe(3500);
  });
});
