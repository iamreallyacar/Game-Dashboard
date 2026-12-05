import { describe, expect, it } from 'vitest';
import { BOARD_SIZE } from '../../../packages/block-game/src/game-state.js';
import { cellIndexAt, columnOf, rowOf } from '../../../packages/block-game/src/board.js';
import { applyPlacement } from '../../../packages/block-game/src/place-shape.js';
import {
  linesClearedByPlacement,
  shapeFitsAnywhere,
  shapeFitsAt,
} from '../../../packages/block-game/src/shape-fit.js';
import {
  cellsFromRows,
  CHECKERBOARD_ROWS,
  makeTestState,
} from '../../../packages/block-game/src/test-support.js';

const ROW_4_AND_COLUMN_7 = [
  '.......0..',
  '.......0..',
  '.......0..',
  '.......0..',
  '0000000.00',
  '.......0..',
  '.......0..',
  '.......0..',
  '.......0..',
  '.......0..',
];

describe('board', () => {
  it('board_turns_a_row_and_column_into_the_reading_order_cell_index_and_back_for_the_fixed_10_by_10_board', () => {
    expect(BOARD_SIZE).toBe(10);
    expect(cellIndexAt(0, 0)).toBe(0);
    expect(cellIndexAt(2, 4)).toBe(24);
    expect(rowOf(24)).toBe(2);
    expect(columnOf(24)).toBe(4);
    expect(cellIndexAt(9, 9)).toBe(99);
  });
});

describe('shape-fit', () => {
  it('shape-fit_reports_whether_a_shape_fits_at_a_position_or_anywhere_and_lets_a_shape_wrap_a_filled_cell_in_a_bounding_box_gap', () => {
    const gapBoard = makeTestState({
      cells: cellsFromRows([
        '..........',
        '.0........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
      ]),
    });
    expect(shapeFitsAt(gapBoard, 'corner-big-top-left', 0, 0)).toBe(true);
    expect(shapeFitsAt(gapBoard, 'square-2', 0, 0)).toBe(false);
    expect(shapeFitsAt(gapBoard, 'single', 1, 1)).toBe(false);
    expect(shapeFitsAt(gapBoard, 'square-2', 9, 9)).toBe(false);

    const checkerboard = makeTestState({ cells: cellsFromRows(CHECKERBOARD_ROWS) });
    expect(shapeFitsAnywhere(checkerboard, 'single')).toBe(true);
    expect(shapeFitsAnywhere(checkerboard, 'square-2')).toBe(false);
  });

  it('shape-fit_previews_the_rows_and_columns_a_placement_would_clear_and_throws_where_the_shape_does_not_fit', () => {
    const board = makeTestState({ cells: cellsFromRows(ROW_4_AND_COLUMN_7) });
    expect(linesClearedByPlacement(board, 'single', 4, 7)).toEqual({
      rows: [4],
      columns: [7],
    });
    const fullBoard = makeTestState({
      cells: cellsFromRows(Array.from({ length: 10 }, () => '0000000000')),
    });
    expect(() => linesClearedByPlacement(fullBoard, 'single', 0, 0)).toThrow(/does not fit/);
  });
});

describe('place-shape line scoring', () => {
  it('place-shape_clears_full_rows_and_columns_together_and_counts_the_crossing_cell_once', () => {
    const state = makeTestState({
      cells: cellsFromRows(ROW_4_AND_COLUMN_7),
      slots: ['single', 'single', 'single'],
    });
    const result = applyPlacement(state, 0, 4, 7);
    expect(result.accepted).toBe(true);
    if (!result.accepted) {
      return;
    }
    expect(result.clearedRows).toEqual([4]);
    expect(result.clearedColumns).toEqual([7]);
    expect(result.clearedCellIndexes).toHaveLength(19);
    expect(result.clearedCellIndexes).toContain(cellIndexAt(4, 7));
    expect(result.clearedCellIndexes.filter((index) => index === cellIndexAt(4, 7))).toHaveLength(
      1,
    );
    expect(result.state.cells[cellIndexAt(4, 7)]).toBeNull();
    expect(result.state.linesCleared).toBe(2);
    expect(result.state.streak).toBe(1);
  });

  it('place-shape_scores_one_point_per_placed_block_plus_10_times_the_squared_line_count_times_the_streak', () => {
    const state = makeTestState({
      cells: cellsFromRows(ROW_4_AND_COLUMN_7),
      slots: ['single', 'single', 'single'],
      streak: 2,
    });
    const result = applyPlacement(state, 0, 4, 7);
    expect(result.accepted).toBe(true);
    if (!result.accepted) {
      return;
    }
    expect(result.pointsEarned).toBe(121);
    expect(result.state.score).toBe(121);
    expect(result.state.streak).toBe(3);
  });

  it('place-shape_extends_the_streak_when_a_placement_clears_a_line_and_resets_it_when_none_clears', () => {
    const clearingState = makeTestState({
      cells: cellsFromRows(ROW_4_AND_COLUMN_7),
      slots: ['single', 'single', 'single'],
      streak: 2,
    });
    const clearing = applyPlacement(clearingState, 0, 4, 7);
    expect(clearing.accepted && clearing.state.streak).toBe(3);

    const quietState = makeTestState({
      cells: cellsFromRows(Array.from({ length: 10 }, () => '..........')),
      slots: ['single', 'single', 'single'],
      streak: 3,
    });
    const quiet = applyPlacement(quietState, 0, 0, 0);
    expect(quiet.accepted && quiet.state.streak).toBe(0);
    expect(quiet.accepted && quiet.state.score).toBe(1);
  });
});
