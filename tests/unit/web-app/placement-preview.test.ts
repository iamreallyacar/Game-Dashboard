import { BOARD_SIZE, type BoardCell, type BoardGrid } from '@local/block-game';
import { describe, expect, it } from 'vitest';
import { buildPlacementPreview } from '../../../apps/web/src/games/block-game/placement-preview.js';

function boardWithAlmostFullTopRow(): BoardGrid {
  const cells: BoardCell[] = Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, index) =>
    index < BOARD_SIZE - 2 ? 0 : null,
  );
  return { cells };
}

describe('placement-preview', () => {
  it('placement-preview_shows_the_covered_and_clearing_cells_for_a_fitting_drop_and_marks_an_occupied_drop_as_not_fitting', () => {
    expect(
      buildPlacementPreview(boardWithAlmostFullTopRow(), 'line-2-horizontal', {
        topRow: 0,
        leftColumn: 8,
      }),
    ).toEqual({
      coveredCellIndexes: [8, 9],
      fits: true,
      clearingCellIndexes: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    });
    expect(
      buildPlacementPreview(boardWithAlmostFullTopRow(), 'square-2', {
        topRow: 0,
        leftColumn: 0,
      }),
    ).toEqual({
      coveredCellIndexes: [0, 1, 10, 11],
      fits: false,
      clearingCellIndexes: [],
    });
  });

  it('placement-preview_throws_for_a_drop_target_that_sticks_out_of_the_board', () => {
    expect(() =>
      buildPlacementPreview(boardWithAlmostFullTopRow(), 'square-2', { topRow: 9, leftColumn: 0 }),
    ).toThrow('sticks out of the board');
  });
});
