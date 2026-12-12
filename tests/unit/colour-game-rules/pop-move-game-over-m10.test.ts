import { describe, expect, it } from 'vitest';
import {
  applyMove,
  applyPop,
  isGameOver,
  parseGameState,
  type ColourId,
  type GameState,
  type PopResult,
} from '@local/colour-game';
import { colourCellsFromRows, colourStateFromRows } from '../../helpers/m10.js';

const EMPTY_ROWS: readonly string[] = [
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
];

const SELECTION_ROWS: readonly string[] = [
  'RBGYRBGYRB',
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

const FOUR_LEFT_ROWS: readonly string[] = ['RBGYPP....', ...EMPTY_ROWS.slice(0, 9)];

const ZERO_LEFT_ROWS: readonly string[] = ['PP........', ...EMPTY_ROWS.slice(0, 9)];

const TWELVE_LEFT_ROWS: readonly string[] = [
  'PP........',
  '..........',
  '..........',
  '..........',
  '..RBGY....',
  '..GYRB....',
  '..RBGY....',
  '..........',
  '..........',
  '..........',
];

function accepted(result: PopResult) {
  if (!result.accepted) {
    throw new Error(`Expected an accepted pop, got ${result.reason}`);
  }
  return result;
}

function countColour(state: GameState, colour: ColourId): number {
  return state.cells.filter((cell) => cell === colour).length;
}

describe('pop', () => {
  it('pop_removes_exactly_the_group_awards_its_points_and_updates_score_and_tiles_left', () => {
    const state = colourStateFromRows(SELECTION_ROWS, { score: 40, difficulty: 'hard' });
    const result = accepted(applyPop(state, 21));
    expect(result.poppedIndexes).toEqual([21, 22]);
    expect(result.pointsEarned).toBe(10);
    expect(result.clearBonus).toBe(0);
    expect(result.gameOver).toBe(false);
    expect(result.state.score).toBe(50);
    expect(result.state.tilesLeft).toBe(98);
    expect(result.state.difficulty).toBe('hard');
    expect(result.state.randomState).toBe(state.randomState);
    expect(result.state.cells).toHaveLength(100);
    expect(
      (result.state.cells as readonly (ColourId | null)[]).filter((cell) => cell === null),
    ).toHaveLength(2);
    for (const colour of ['red', 'blue', 'green', 'yellow', 'purple'] as const) {
      const removed = colour === 'red' ? 2 : 0;
      expect(countColour(result.state, colour), colour).toBe(countColour(state, colour) - removed);
    }
  });

  it('pop_adds_the_clear_bonus_when_the_pop_ends_the_game_with_fewer_than_10_tiles', () => {
    const fourLeft = accepted(applyPop(colourStateFromRows(FOUR_LEFT_ROWS, { score: 490 }), 4));
    expect(fourLeft.state.tilesLeft).toBe(4);
    expect(fourLeft.gameOver).toBe(true);
    expect(fourLeft.clearBonus).toBe(600);
    expect(fourLeft.state.score).toBe(1100);

    const zeroLeft = accepted(applyPop(colourStateFromRows(ZERO_LEFT_ROWS), 0));
    expect(zeroLeft.state.tilesLeft).toBe(0);
    expect(zeroLeft.gameOver).toBe(true);
    expect(zeroLeft.clearBonus).toBe(1000);
    expect(zeroLeft.state.score).toBe(1010);
  });

  it('pop_adds_no_clear_bonus_when_the_game_ends_with_10_or_more_tiles_or_continues', () => {
    const twelveLeft = accepted(applyPop(colourStateFromRows(TWELVE_LEFT_ROWS, { score: 890 }), 0));
    expect(twelveLeft.state.tilesLeft).toBe(12);
    expect(twelveLeft.gameOver).toBe(true);
    expect(twelveLeft.clearBonus).toBe(0);
    expect(twelveLeft.state.score).toBe(900);

    const continuing = accepted(applyPop(colourStateFromRows(SELECTION_ROWS), 21));
    expect(continuing.gameOver).toBe(false);
    expect(continuing.clearBonus).toBe(0);
  });

  it('pop_refuses_an_empty_cell_an_isolated_tile_and_an_index_outside_the_board_without_changing_the_state', () => {
    const emptyBoard = SELECTION_ROWS.map((row, index) => (index === 0 ? `.BGYRBGYRB` : row));
    const emptyState = colourStateFromRows(emptyBoard);
    expect(applyPop(emptyState, 0)).toEqual({ accepted: false, reason: 'empty-cell' });
    expect(emptyState).toEqual(colourStateFromRows(emptyBoard));

    const isolatedState = colourStateFromRows(SELECTION_ROWS);
    expect(applyPop(isolatedState, 3)).toEqual({ accepted: false, reason: 'isolated-tile' });
    expect(isolatedState).toEqual(colourStateFromRows(SELECTION_ROWS));

    for (const index of [-1, 100, 1.5]) {
      expect(applyPop(isolatedState, index), String(index)).toEqual({
        accepted: false,
        reason: 'cell-out-of-range',
      });
    }
  });
});

describe('game-over', () => {
  it('game-over_reports_false_while_a_pair_touches_on_a_side_and_true_with_no_tiles_or_only_diagonal_tiles', () => {
    expect(isGameOver(colourStateFromRows(SELECTION_ROWS))).toBe(false);
    expect(isGameOver(colourStateFromRows(EMPTY_ROWS))).toBe(true);
    expect(
      isGameOver(
        colourStateFromRows([
          '..........',
          '..........',
          '..........',
          '...R......',
          '....R.....',
          '..........',
          '..........',
          '..........',
          '..........',
          '..........',
        ]),
      ),
    ).toBe(true);
  });
});

describe('move', () => {
  it('move_applies_a_pop_and_returns_its_refusal_reasons', () => {
    const state = colourStateFromRows(SELECTION_ROWS, { score: 10 });
    const acceptedMove = accepted(applyMove(state, { type: 'pop', index: 21 }));
    expect(acceptedMove.pointsEarned).toBe(10);
    expect(acceptedMove.state.score).toBe(20);

    const emptyBoard = SELECTION_ROWS.map((row, index) => (index === 0 ? `.BGYRBGYRB` : row));
    expect(applyMove(colourStateFromRows(emptyBoard), { type: 'pop', index: 0 })).toEqual({
      accepted: false,
      reason: 'empty-cell',
    });
    expect(applyMove(state, { type: 'pop', index: 100 })).toEqual({
      accepted: false,
      reason: 'cell-out-of-range',
    });
  });
});

describe('parse-game-state after a pop', () => {
  it('parse-game-state_accepts_a_valid_popped_board_with_empty_cells', () => {
    const poppedRows = SELECTION_ROWS.map((row, index) => {
      if (index === 2) {
        return 'B..YRBGYRB';
      }
      return row;
    });
    const popped = colourStateFromRows(poppedRows, { score: 10 });
    expect(parseGameState(popped)).toEqual(popped);
  });

  it('parse-game-state_rejects_unknown_fields_bad_cells_limits_and_a_tiles_left_mismatch', () => {
    const valid = {
      cells: colourCellsFromRows([
        '..RY......',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
      ]),
      score: 10,
      tilesLeft: 2,
      difficulty: 'normal',
      randomState: 12345,
    };
    expect(parseGameState(valid)).toMatchObject(valid);

    const invalidValues: readonly unknown[] = [
      { ...valid, extra: true },
      { ...valid, cells: [...valid.cells, null] },
      { ...valid, cells: ['orange', null, null, ...valid.cells.slice(3)] },
      { ...valid, cells: [7, null, null, ...valid.cells.slice(3)] },
      { ...valid, score: -1 },
      { ...valid, score: 1.5 },
      { ...valid, tilesLeft: -1 },
      { ...valid, tilesLeft: 101 },
      { ...valid, tilesLeft: 1.5 },
      { ...valid, tilesLeft: 3 },
      { ...valid, difficulty: 'extreme' },
      { ...valid, randomState: -1 },
      { ...valid, randomState: 4294967296 },
      { ...valid, randomState: 1.5 },
      null,
    ];
    for (const value of invalidValues) {
      expect(() => parseGameState(value), JSON.stringify(value)).toThrow();
    }
  });
});
