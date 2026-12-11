import type { Cell, GameState } from '@local/number-game';
import { tapCell } from '../../../apps/web/src/games/number-game/tap-cell.js';
import { describe, expect, it } from 'vitest';

const STATE: GameState = {
  cells: [3, 7, 1, null, 2, 1, 1, 1, 1, 1, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4] as readonly Cell[],
  score: 0,
  stage: 1,
  difficulty: 'normal',
  addNumbersLeft: 5,
  hintsLeft: 3,
  reshuffleLeft: 0,
  randomState: 1,
};

describe('tap-cell', () => {
  it('tap-cell_selects_a_number_deselects_the_same_number_and_ignores_an_empty_cell', () => {
    expect(tapCell(STATE, null, 0)).toEqual({ kind: 'selected', selectedIndex: 0 });
    expect(tapCell(STATE, 0, 0)).toEqual({ kind: 'deselected' });
    expect(tapCell(STATE, null, 3)).toEqual({ kind: 'ignored' });
    expect(tapCell(STATE, 0, 3)).toEqual({ kind: 'ignored' });
  });

  it('tap-cell_matches_a_pair_and_refuses_a_bad_pair_with_its_reason_without_changing_the_state', () => {
    const matched = tapCell(STATE, 0, 1);
    expect(matched.kind).toBe('matched');
    if (matched.kind === 'matched') {
      expect(matched.firstIndex).toBe(0);
      expect(matched.secondIndex).toBe(1);
      expect(matched.match.state.cells.slice(0, 2)).toEqual([null, null]);
      expect(matched.match.state.score).toBe(10);
    }
    const before = structuredClone(STATE);
    expect(tapCell(STATE, 0, 2)).toEqual({
      kind: 'refused',
      firstIndex: 0,
      secondIndex: 2,
      reason: 'not-a-pair',
    });
    expect(tapCell(STATE, 2, 9)).toEqual({
      kind: 'refused',
      firstIndex: 2,
      secondIndex: 9,
      reason: 'no-line-of-sight',
    });
    expect(STATE).toEqual(before);
  });
});
