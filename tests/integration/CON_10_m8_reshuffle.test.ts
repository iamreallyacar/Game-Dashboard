import { applyReshuffle, BOARD_WIDTH, type GameState } from '@local/number-game';
import { createRandomState, shuffleRandomItems } from '@local/seeded-random';
import { cellsFromRows, makeTestState } from '../../packages/number-game/src/test-support.js';
import { describe, expect, it } from 'vitest';

function state(): GameState {
  return makeTestState({
    cells: cellsFromRows(['1234567891', '234567....']),
    stage: 2,
    score: 40,
    reshuffleLeft: 1,
  });
}

function sortedDigits(cells: readonly (number | null)[]): readonly number[] {
  return cells.filter((cell): cell is number => cell !== null).sort();
}

describe('CON-10 Number Game Rules to Seeded Random for Reshuffle', () => {
  it('CON_10_reshuffle_arranges_the_same_board_and_next_state_for_the_same_starting_state', () => {
    const first = applyReshuffle(state());
    const second = applyReshuffle(state());
    expect(first).toEqual(second);
    expect(first.accepted).toBe(true);
    if (!first.accepted) {
      return;
    }
    expect(sortedDigits(first.state.cells)).toEqual(sortedDigits(state().cells));
    expect(first.state.cells.length % BOARD_WIDTH).toBe(0);
    expect(first.state.reshuffleLeft).toBe(0);

    const shuffleFirst = shuffleRandomItems(createRandomState(123), ['a', 'b', 'c', 'd']);
    const shuffleSecond = shuffleRandomItems(createRandomState(123), ['a', 'b', 'c', 'd']);
    expect(shuffleSecond).toEqual(shuffleFirst);
  });
});
