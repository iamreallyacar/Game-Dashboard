// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CellIndex, ColourId } from '@local/colour-game';
import ColourGameBoard from '../../apps/web/src/games/colour-game/ColourGameBoard.svelte';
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

describe('games/colour-game/ColourGameBoard.svelte M11', () => {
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
