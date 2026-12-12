// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import type { ColourId } from '@local/colour-game';
import ColourGameBoard from '../../apps/web/src/games/colour-game/ColourGameBoard.svelte';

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

function cells(): readonly ColourId[] {
  const board = Array.from({ length: 100 }, (_, index) => PRESET[index % PRESET.length] ?? 'red');
  board[21] = 'red';
  return board;
}

const BOARD_PROPS = {
  selectedGroup: [],
  refusedIndex: null,
  popEffects: [],
  reducedMotion: false,
  gameOver: false,
  onSelect: () => undefined,
} as const;

afterEach(cleanup);

describe('games/colour-game/ColourGameBoard.svelte', () => {
  it('ColourGameBoard_draws_100_tiles_with_every_colour_symbol_and_a_tooltip', () => {
    render(ColourGameBoard, { props: { cells: cells(), ...BOARD_PROPS } });
    expect(screen.getAllByRole('button')).toHaveLength(100);
    expect(screen.getAllByText('●').length).toBeGreaterThan(0);
    expect(screen.getAllByText('▲').length).toBeGreaterThan(0);
    expect(screen.getAllByText('■').length).toBeGreaterThan(0);
    expect(screen.getAllByText('★').length).toBeGreaterThan(0);
  });

  it('ColourGameBoard_gives_each_tile_a_colour_symbol_row_and_column_name_and_a_colour_name_tooltip', () => {
    render(ColourGameBoard, { props: { cells: cells(), ...BOARD_PROPS } });
    for (const row of [1, 3, 10]) {
      for (const column of [1, 2, 10]) {
        const index = (row - 1) * 10 + (column - 1);
        const colourId = cells()[index] ?? 'red';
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
});
