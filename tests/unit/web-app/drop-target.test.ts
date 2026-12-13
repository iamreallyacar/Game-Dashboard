import { describe, expect, it } from 'vitest';
import {
  cellPitchOf,
  findDropTarget,
  grabOffsetFor,
  TOUCH_LIFT_PX,
  type BoardMetrics,
} from '../../../apps/web/src/games/block-game/drop-target.js';

const BOARD: BoardMetrics = { left: 100, top: 200, innerWidth: 399, gridLinePx: 1 };
const SQUARE_2 = { width: 2, height: 2 };
const LINE_3_WIDE = { width: 3, height: 1 };
const LINE_5_WIDE = { width: 5, height: 1 };

describe('drop-target', () => {
  it('drop-target_snaps_a_dragged_shape_to_the_nearest_cell_and_pulls_it_back_from_an_edge', () => {
    expect(cellPitchOf(BOARD)).toBe(40);
    expect(findDropTarget(BOARD, SQUARE_2, { x: 100 + 3 * 40 + 15, y: 200 + 2 * 40 - 15 })).toEqual(
      { topRow: 2, leftColumn: 3 },
    );
    expect(findDropTarget(BOARD, LINE_3_WIDE, { x: 100 - 30, y: 200 - 15 })).toEqual({
      topRow: 0,
      leftColumn: 0,
    });
    expect(findDropTarget(BOARD, LINE_5_WIDE, { x: 100 + 7 * 40, y: 200 + 9 * 40 + 15 })).toEqual({
      topRow: 9,
      leftColumn: 5,
    });
    expect(
      findDropTarget(BOARD, { width: 4, height: 4 }, { x: 100 + 8 * 40, y: 200 + 8 * 40 }),
    ).toEqual({ topRow: 6, leftColumn: 6 });
  });

  it('drop-target_lifts_a_touch_drag_above_the_finger_and_gives_no_target_off_the_board', () => {
    expect(grabOffsetFor(SQUARE_2, 40, 'touch')).toEqual({ x: 40, y: 80 + TOUCH_LIFT_PX });
    expect(grabOffsetFor(SQUARE_2, 40, 'mouse')).toEqual({ x: 40, y: 40 });
    expect(grabOffsetFor(SQUARE_2, 40, 'pen')).toEqual({ x: 40, y: 40 });
    expect(findDropTarget(BOARD, LINE_3_WIDE, { x: 100 - 61, y: 200 })).toBeNull();
    expect(findDropTarget(BOARD, SQUARE_2, { x: 100, y: 200 + 400 - 39 })).toBeNull();
    expect(findDropTarget(BOARD, SQUARE_2, { x: 100, y: 200 - 41 })).toBeNull();
  });
});
