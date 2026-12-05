// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import BlockGameBoard from '../../apps/web/src/games/block-game/BlockGameBoard.svelte';
import type { ClearEffect } from '../../apps/web/src/games/block-game/clear-effect.js';
import type { PlacementPreview } from '../../apps/web/src/games/block-game/placement-preview.js';
import { cellsFromRows } from '../../packages/block-game/src/test-support.js';

const EMPTY_CELLS = cellsFromRows(Array.from({ length: 10 }, () => '..........'));
const ONE_FILLED = cellsFromRows([
  '0.........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
]);

function renderBoard(
  overrides: {
    readonly cells?: readonly (0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | null)[];
    readonly preview?: PlacementPreview | null;
    readonly clearEffects?: readonly ClearEffect[];
    readonly selecting?: boolean;
    readonly reducedMotion?: boolean;
  } = {},
) {
  const onPreviewCell = vi.fn();
  const onChooseCell = vi.fn();
  const result = render(BlockGameBoard, {
    props: {
      cells: overrides.cells ?? EMPTY_CELLS,
      preview: overrides.preview ?? null,
      previewColour: 3,
      clearEffects: overrides.clearEffects ?? [],
      selecting: overrides.selecting ?? false,
      reducedMotion: overrides.reducedMotion ?? false,
      onPreviewCell,
      onChooseCell,
    },
  });
  return { ...result, onPreviewCell, onChooseCell };
}

afterEach(cleanup);

describe('games/block-game/BlockGameBoard.svelte', () => {
  it('BlockGameBoard_turns_cells_into_row_and_column_destination_buttons_while_a_slot_is_selected', () => {
    renderBoard({ cells: ONE_FILLED, selecting: true });
    expect(screen.getAllByRole('button')).toHaveLength(100);
    expect(screen.getByRole('button', { name: 'Row 3, column 4' })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Row 1, column 1' }).classList.contains('filled'),
    ).toBe(true);
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('BlockGameBoard_stays_a_labelled_image_with_no_cell_controls_while_no_slot_is_selected_or_a_shape_is_dragged', () => {
    renderBoard({
      preview: { coveredCellIndexes: [0, 1, 10, 11], fits: true, clearingCellIndexes: [] },
    });
    expect(screen.getByRole('img', { name: 'Board, 10 by 10, 0 cells filled' })).toBeTruthy();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('BlockGameBoard_marks_fitting_blocked_and_clearing_previews', () => {
    const { container } = renderBoard({
      preview: {
        coveredCellIndexes: [0, 1, 10, 11],
        fits: true,
        clearingCellIndexes: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
      },
    });
    expect(container.querySelectorAll('.cell.ghost')).toHaveLength(4);
    expect(container.querySelectorAll('.cell.blocked')).toHaveLength(0);
    expect(container.querySelectorAll('.cell.clearing')).toHaveLength(10);
    cleanup();

    const blocked = renderBoard({
      preview: { coveredCellIndexes: [0, 1, 10, 11], fits: false, clearingCellIndexes: [] },
    });
    expect(blocked.container.querySelectorAll('.cell.blocked')).toHaveLength(4);
    expect(blocked.container.querySelectorAll('.cell.clearing')).toHaveLength(0);
  });

  it('BlockGameBoard_shows_a_static_highlight_on_cleared_cells_when_the_device_asks_for_reduced_motion', () => {
    const effect: ClearEffect = {
      id: 1,
      clearedCells: [
        { row: 0, column: 0 },
        { row: 0, column: 1 },
      ],
      pointsAt: { row: 0, column: 0 },
      pointsEarned: 30,
      cheerWords: '發',
    };
    const { container } = renderBoard({ clearEffects: [effect], reducedMotion: true });
    expect(container.querySelectorAll('.static-highlight')).toHaveLength(2);
    expect(container.querySelectorAll('.flash')).toHaveLength(0);
    expect(screen.getByText('+30', { exact: true })).toBeTruthy();
    expect(screen.getByText('發', { exact: true })).toBeTruthy();
  });
});
