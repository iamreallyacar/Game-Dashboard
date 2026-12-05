// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Cell, CellPair } from '@local/number-game';
import NumberGameBoard from '../../apps/web/src/games/number-game/NumberGameBoard.svelte';
import type { MatchEffect } from '../../apps/web/src/games/number-game/match-effect.js';

const CELLS = [3, null, 7, 1, null, null, null, null, null, null] as readonly Cell[];

interface BoardProps {
  readonly cells: readonly Cell[];
  readonly width: number;
  readonly selectedIndex: number | null;
  readonly hintPair: CellPair | null;
  readonly rejectedPair: CellPair | null;
  readonly matchEffects: readonly MatchEffect[];
  readonly reducedMotion: boolean;
  readonly disabled: boolean;
  readonly onTap: (index: number) => void;
}

function renderBoard(overrides: Partial<BoardProps> = {}) {
  return render(NumberGameBoard, {
    props: {
      cells: CELLS,
      width: 10,
      selectedIndex: null,
      hintPair: null,
      rejectedPair: null,
      matchEffects: [],
      reducedMotion: false,
      disabled: false,
      onTap: vi.fn(),
      ...overrides,
    },
  });
}

afterEach(cleanup);

describe('games/number-game/NumberGameBoard.svelte', () => {
  it('NumberGameBoard_renders_numbered_buttons_with_row_and_column_names_empty_cells_without_controls_and_selected_hinted_and_refused_markers', () => {
    const { container } = renderBoard({
      selectedIndex: 0,
      hintPair: { firstIndex: 2, secondIndex: 3 },
      rejectedPair: { firstIndex: 0, secondIndex: 2 },
    });
    expect(screen.getByRole('button', { name: 'Row 1, column 1: 3' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Row 1, column 3: 7' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Row 1, column 4: 1' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Row 1, column 2/ })).toBeNull();
    expect(container.querySelectorAll('span.cell.empty')).toHaveLength(7);

    expect(
      screen.getByRole('button', { name: 'Row 1, column 1: 3' }).getAttribute('aria-pressed'),
    ).toBe('true');
    expect(
      screen.getByRole('button', { name: 'Row 1, column 3: 7' }).classList.contains('hinted'),
    ).toBe(true);
    expect(
      screen.getByRole('button', { name: 'Row 1, column 4: 1' }).classList.contains('hinted'),
    ).toBe(true);
    expect(
      screen.getByRole('button', { name: 'Row 1, column 1: 3' }).classList.contains('rejected'),
    ).toBe(true);
    expect(
      screen.getByRole('button', { name: 'Row 1, column 3: 7' }).classList.contains('rejected'),
    ).toBe(true);
  });

  it('NumberGameBoard_draws_a_match_effect_over_the_positions_taken_before_the_match', () => {
    const effect: MatchEffect = {
      id: 1,
      firstCell: { row: 0, column: 0 },
      secondCell: { row: 2, column: 4 },
      pointsEarned: 10,
      cheerWords: '發',
    };
    const { container } = renderBoard({ matchEffects: [effect] });
    const bursts = [...container.querySelectorAll('.over-cell.burst')];
    expect(bursts).toHaveLength(2);
    expect(bursts[0]?.getAttribute('style')).toMatch(/--row:\s*0/);
    expect(bursts[0]?.getAttribute('style')).toMatch(/--column:\s*0/);
    expect(bursts[1]?.getAttribute('style')).toMatch(/--row:\s*2/);
    expect(bursts[1]?.getAttribute('style')).toMatch(/--column:\s*4/);
    expect(screen.getByText('+10', { exact: true })).toBeTruthy();
    expect(screen.getByText('發', { exact: true })).toBeTruthy();
  });

  it('NumberGameBoard_disables_every_numbered_cell_at_game_over', () => {
    renderBoard({ disabled: true });
    for (const button of screen.getAllByRole('button')) {
      expect((button as HTMLButtonElement).disabled).toBe(true);
    }
  });
});
