import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CellIndex, ColourId } from '@local/colour-game';
import ColourGameBoard from '../../apps/web/src/games/colour-game/ColourGameBoard.svelte';
import type { PopEffect } from '../../apps/web/src/games/colour-game/colour-game-selection.js';
import { colourCellsFromRows } from '../helpers/game-fixtures.js';

const PRESET: readonly ColourId[] = ['red', 'blue', 'green', 'yellow'];

const COLOUR_TEXT: Readonly<
  Record<ColourId, { readonly name: string; readonly symbolLabel: string }>
> = {
  red: { name: 'Red', symbolLabel: 'filled circle' },
  blue: { name: 'Blue', symbolLabel: 'filled triangle' },
  green: { name: 'Green', symbolLabel: 'filled square' },
  yellow: { name: 'Yellow', symbolLabel: 'filled star' },
  purple: { name: 'Purple', symbolLabel: 'filled diamond' },
};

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

function presetCells(): readonly ColourId[] {
  const board = Array.from({ length: 100 }, (_, index) => PRESET[index % PRESET.length] ?? 'red');
  board[21] = 'red';
  return board;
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
  it('ColourGameBoard_draws_100_tiles_with_every_colour_symbol_and_a_tooltip', () => {
    render(ColourGameBoard, { props: boardProps({ cells: presetCells() }) });
    expect(screen.getAllByRole('button')).toHaveLength(100);
    expect(screen.getAllByText('●').length).toBeGreaterThan(0);
    expect(screen.getAllByText('▲').length).toBeGreaterThan(0);
    expect(screen.getAllByText('■').length).toBeGreaterThan(0);
    expect(screen.getAllByText('★').length).toBeGreaterThan(0);
  });

  it('ColourGameBoard_gives_each_tile_a_colour_symbol_row_and_column_name_and_a_colour_name_tooltip', () => {
    const cells = presetCells();
    render(ColourGameBoard, { props: boardProps({ cells }) });
    for (const row of [1, 3, 10]) {
      for (const column of [1, 2, 10]) {
        const index = (row - 1) * 10 + (column - 1);
        const colourId = cells[index] ?? 'red';
        const colour = COLOUR_TEXT[colourId];
        const tile = screen.getByRole('button', {
          name: `${colour.name} ${colour.symbolLabel}, row ${String(row)} column ${String(column)}`,
        });
        expect(tile.getAttribute('title')).toBe(colour.name);
      }
    }
    expect(screen.getByRole('button', { name: 'Red filled circle, row 3 column 2' })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Green filled square, row 1 column 3' }),
    ).toBeTruthy();
  });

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

  it('ColourGameBoard_passes_each_pop_effects_cheer_words_and_clear_bonus_to_the_points_pop_up', () => {
    render(ColourGameBoard, {
      props: boardProps({
        popEffects: [
          {
            id: 1,
            poppedCells: [
              { row: 2, column: 1 },
              { row: 2, column: 2 },
            ],
            pointsAt: { row: 1, column: 1 },
            pointsEarned: 10,
            clearBonus: 600,
            cheerWords: '發',
          },
          {
            id: 2,
            poppedCells: [{ row: 5, column: 5 }],
            pointsAt: { row: 4, column: 5 },
            pointsEarned: 100,
            clearBonus: 0,
            cheerWords: null,
          },
        ],
      }),
    });
    expect(screen.getByText('+10', { exact: true })).toBeTruthy();
    expect(screen.getByText(/Clear bonus \+600/)).toBeTruthy();
    expect(screen.getByText('發', { exact: true })).toBeTruthy();
    expect(screen.getByText('+100', { exact: true })).toBeTruthy();
    expect(document.querySelectorAll('.cheer-words')).toHaveLength(1);
    expect(document.querySelectorAll('.pop-up')).toHaveLength(2);
  });
});
