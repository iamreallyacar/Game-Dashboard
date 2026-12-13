import { getShape, type ShapeSlots } from '@local/block-game';
import { describe, expect, it } from 'vitest';
import {
  chooseSlot,
  describeDestination,
  placementMoveFor,
  previewPlacementForCell,
  type SlotSelection,
} from '../../../apps/web/src/games/block-game/block-game-selection.js';
import { describeShape } from '../../../apps/web/src/games/block-game/block-game-ui.js';
import { cellsFromRows, makeTestState } from '../../../packages/block-game/src/test-support.js';

const SLOTS: ShapeSlots = ['single', 'square-2', 'line-3-horizontal'];
const FIRST: SlotSelection = { slotIndex: 0, shapeId: 'single' };
const SECOND: SlotSelection = { slotIndex: 1, shapeId: 'square-2' };

describe('block-game-selection', () => {
  it('block-game-selection_selects_switches_and_deselects_a_filled_slot_and_refuses_an_empty_or_out_of_range_slot', () => {
    expect(chooseSlot(SLOTS, null, 0)).toEqual({ kind: 'selected', selection: FIRST });
    expect(chooseSlot(SLOTS, FIRST, 1)).toEqual({ kind: 'selected', selection: SECOND });
    expect(chooseSlot(SLOTS, FIRST, 0)).toEqual({ kind: 'deselected' });
    expect(chooseSlot([null, 'single', 'single'], null, 0)).toEqual({
      kind: 'refused',
      reason: 'slot-empty',
    });
    expect(chooseSlot(SLOTS, null, 3)).toEqual({
      kind: 'refused',
      reason: 'slot-out-of-range',
    });
    expect(chooseSlot(SLOTS, null, 1.5)).toEqual({
      kind: 'refused',
      reason: 'slot-out-of-range',
    });
  });

  it('block-game-selection_previews_a_destination_cell_marks_a_blocked_or_off_board_destination_as_not_fitting_and_describes_the_cell_and_move', () => {
    const emptyBoard = makeTestState({
      cells: cellsFromRows(Array.from({ length: 10 }, () => '..........')),
    });
    expect(previewPlacementForCell(emptyBoard, 'square-2', { row: 2, column: 3 })).toEqual({
      coveredCellIndexes: [23, 24, 33, 34],
      fits: true,
      clearingCellIndexes: [],
    });
    expect(placementMoveFor(SECOND, { row: 2, column: 3 })).toEqual({
      type: 'place-shape',
      slotIndex: 1,
      topRow: 2,
      leftColumn: 3,
    });
    expect(describeDestination({ row: 2, column: 3 })).toBe('Row 3, column 4');

    const blockedBoard = makeTestState({
      cells: cellsFromRows([
        '..........',
        '..........',
        '...0......',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
      ]),
    });
    expect(previewPlacementForCell(blockedBoard, 'square-2', { row: 2, column: 3 })).toEqual({
      coveredCellIndexes: [23, 24, 33, 34],
      fits: false,
      clearingCellIndexes: [],
    });

    expect(previewPlacementForCell(emptyBoard, 'square-2', { row: 9, column: 9 })).toEqual({
      coveredCellIndexes: [99],
      fits: false,
      clearingCellIndexes: [],
    });
  });

  it('block-game-selection_previews_every_cell_of_the_rows_and_columns_a_placement_would_clear', () => {
    const board = makeTestState({
      cells: cellsFromRows([
        '..........',
        '..........',
        '000..00000',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
      ]),
    });
    const preview = previewPlacementForCell(board, 'square-2', { row: 2, column: 3 });
    expect(preview.fits).toBe(true);
    expect(preview.coveredCellIndexes).toEqual([23, 24, 33, 34]);
    expect([...preview.clearingCellIndexes].sort((first, second) => first - second)).toEqual([
      20, 21, 22, 23, 24, 25, 26, 27, 28, 29,
    ]);
  });
});

describe('describe-shape', () => {
  it('describe-shape_describes_a_shapes_block_count_and_size_for_an_accessible_name', () => {
    expect(describeShape(getShape('single'))).toBe('1 block, 1 wide, 1 tall');
    expect(describeShape(getShape('l-wide-top-foot-left'))).toBe('4 blocks, 3 wide, 2 tall');
    expect(describeShape(getShape('line-5-vertical'))).toBe('5 blocks, 1 wide, 5 tall');
  });
});
