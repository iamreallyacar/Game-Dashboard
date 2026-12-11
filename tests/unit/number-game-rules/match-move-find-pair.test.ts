import { applyMatch, applyMove, createGame, isGameOver, type GameState } from '@local/number-game';
import { describe, expect, it } from 'vitest';
import { cellsFromRows } from '../../../packages/number-game/src/test-support.js';

function state(cells: readonly (number | null)[], overrides: Partial<GameState> = {}): GameState {
  return {
    cells: cells as GameState['cells'],
    score: 0,
    stage: 1,
    difficulty: 'normal',
    addNumbersLeft: 5,
    hintsLeft: 3,
    reshuffleLeft: 0,
    randomState: 12345,
    ...overrides,
  };
}

describe('match', () => {
  it('match_clears_pairs_across_rows_columns_diagonals_and_the_reading_order_edge', () => {
    const cases: readonly [readonly (number | null)[], number, number][] = [
      [cellsFromRows(['11.2......']), 0, 1],
      [cellsFromRows(['1.3.......', '1.4.......']), 0, 10],
      [cellsFromRows(['1.3.......', '.1.4......']), 0, 11],
      [cellsFromRows(['........31', '1.......4.']), 9, 10],
    ];
    for (const [cells, firstIndex, secondIndex] of cases) {
      const result = applyMatch(state(cells), firstIndex, secondIndex);
      expect(result.accepted, `cells ${String(firstIndex)}, ${String(secondIndex)}`).toBe(true);
      if (!result.accepted) {
        continue;
      }
      expect(result.state.cells[firstIndex]).toBeNull();
      expect(result.state.cells[secondIndex]).toBeNull();
      expect(result.state.score).toBe(10);
    }
  });

  it('match_refuses_bad_pairs_without_changing_the_state_and_removes_empty_rows', () => {
    const board = state(cellsFromRows(['11........', '23........', '4.........']));
    for (const [firstIndex, secondIndex, reason] of [
      [99, 0, 'cell-out-of-range'],
      [0, 0, 'same-cell'],
      [0, 2, 'empty-cell'],
      [1, 2, 'empty-cell'],
    ] as const) {
      expect(applyMatch(board, firstIndex, secondIndex)).toEqual({ accepted: false, reason });
    }
    const blocked = state(cellsFromRows(['1.3.1.....']));
    expect(applyMatch(state(cellsFromRows(['11........'])), 0, 3)).toEqual({
      accepted: false,
      reason: 'empty-cell',
    });
    expect(applyMatch(state(cellsFromRows(['1.3.1.....'])), 0, 2)).toEqual({
      accepted: false,
      reason: 'not-a-pair',
    });
    expect(applyMatch(blocked, 0, 4)).toEqual({ accepted: false, reason: 'no-line-of-sight' });
    expect(board).toEqual(state(cellsFromRows(['11........', '23........', '4.........'])));

    const cleared = applyMatch(board, 0, 1);
    expect(cleared.accepted).toBe(true);
    if (cleared.accepted) {
      expect(cleared.removedRowCount).toBe(1);
      expect(cleared.state.cells).toEqual(cellsFromRows(['23........', '4.........']));
    }
  });
});

describe('move', () => {
  it('move_dispatches_match_add_numbers_and_hint_moves', () => {
    expect(
      applyMove(state(cellsFromRows(['11........'])), {
        type: 'match',
        firstIndex: 0,
        secondIndex: 1,
      }).accepted,
    ).toBe(true);
    expect(applyMove(state(cellsFromRows(['11........'])), { type: 'hint' })).toMatchObject({
      accepted: true,
      state: { hintsLeft: 2 },
    });
    const game = createGame({ difficulty: 'easy', seed: 12345 });
    expect(applyMove(game, { type: 'add-numbers' })).toMatchObject({
      accepted: true,
      state: { addNumbersLeft: 7 },
    });
  });
});

describe('find-pair', () => {
  it('find-pair_reports_game_over_only_when_no_pair_and_no_add_numbers_remain', () => {
    expect(isGameOver(state(cellsFromRows(['11........'])))).toBe(false);
    expect(isGameOver(state(cellsFromRows(['23........']), { addNumbersLeft: 1 }))).toBe(false);
    expect(isGameOver(state(cellsFromRows(['23........']), { addNumbersLeft: 0 }))).toBe(true);
  });
});
