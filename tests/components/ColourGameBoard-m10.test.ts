// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ColourGameBoard from '../../apps/web/src/games/colour-game/ColourGameBoard.svelte';
import type { CellIndex, ColourId } from '@local/colour-game';
import type { PopEffect } from '../../apps/web/src/games/colour-game/pop-effect.js';
import { colourCellsFromRows } from '../helpers/m10.js';

const BOARD_ROWS: readonly string[] = [
  '.BGYRBGYRB',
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

const POP_EFFECT: PopEffect = {
  id: 1,
  poppedCells: [
    { row: 2, column: 1 },
    { row: 2, column: 2 },
  ],
  pointsAt: { row: 1, column: 1 },
  pointsEarned: 10,
  clearBonus: 0,
  cheerWords: null,
};

interface BoardProps {
  readonly cells: readonly (ColourId | null)[];
  readonly selectedGroup: readonly CellIndex[];
  readonly refusedIndex: CellIndex | null;
  readonly popEffects: readonly PopEffect[];
  readonly reducedMotion: boolean;
  readonly gameOver: boolean;
  readonly onSelect: (index: CellIndex) => void;
}

function boardProps(overrides: Partial<BoardProps> = {}): BoardProps {
  return {
    cells: colourCellsFromRows(BOARD_ROWS),
    selectedGroup: [],
    refusedIndex: null,
    popEffects: [],
    reducedMotion: false,
    gameOver: false,
    onSelect: vi.fn(),
    ...overrides,
  };
}

afterEach(cleanup);

describe('games/colour-game/ColourGameBoard.svelte', () => {
  it('ColourGameBoard_draws_100_buttons_with_grid_lines_and_names_empty_cells_by_row_and_column', () => {
    render(ColourGameBoard, { props: boardProps() });
    expect(screen.getAllByRole('button')).toHaveLength(100);
    const empty = screen.getByRole('button', { name: 'Empty, row 1 column 1' });
    expect(empty.textContent).toBe('');
    expect(empty.getAttribute('title')).toBeNull();
  });

  it('ColourGameBoard_names_each_tile_and_reports_its_index_from_a_pointer_enter_or_space', async () => {
    const onSelect = vi.fn();
    render(ColourGameBoard, { props: boardProps({ onSelect }) });
    const first = screen.getByRole('button', { name: 'Red filled circle, row 3 column 2' });
    expect(first.getAttribute('title')).toBe('Red');
    await fireEvent.click(first);
    expect(onSelect).toHaveBeenLastCalledWith(21);

    const second = screen.getByRole('button', { name: 'Red filled circle, row 3 column 3' });
    await fireEvent.keyDown(second, { key: 'Enter' });
    expect(onSelect).toHaveBeenLastCalledWith(22);
    onSelect.mockClear();
    await fireEvent.keyDown(second, { key: ' ' });
    expect(onSelect).toHaveBeenLastCalledWith(22);
  });

  it('ColourGameBoard_highlights_the_group_shows_points_and_keeps_a_static_highlight_under_reduced_motion', () => {
    render(ColourGameBoard, {
      props: boardProps({
        selectedGroup: [21, 22],
        popEffects: [POP_EFFECT],
        refusedIndex: 3,
        reducedMotion: true,
      }),
    });
    for (const name of ['Red filled circle, row 3 column 2', 'Red filled circle, row 3 column 3']) {
      const tile = screen.getByRole('button', { name });
      expect(tile.classList.contains('selected')).toBe(true);
      expect(tile.getAttribute('aria-pressed')).toBe('true');
    }
    expect(screen.getByText('+10', { exact: true })).toBeTruthy();
    expect(document.querySelectorAll('.static-highlight')).toHaveLength(2);
    expect(
      screen
        .getByRole('button', { name: 'Yellow filled star, row 1 column 4' })
        .classList.contains('rejected'),
    ).toBe(true);
  });

  it('ColourGameBoard_disables_every_cell_at_game_over', () => {
    render(ColourGameBoard, { props: boardProps({ gameOver: true }) });
    for (const button of screen.getAllByRole('button')) {
      expect(button).toHaveProperty('disabled', true);
    }
  });
});
