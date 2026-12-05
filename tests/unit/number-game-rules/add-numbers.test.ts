import { applyAddNumbers } from '@local/number-game';
import { countNumbersToAdd } from '../../../packages/number-game/src/add-numbers.js';
import { countNumbers } from '../../../packages/number-game/src/board.js';
import { findValidPair } from '../../../packages/number-game/src/find-pair.js';
import { hasLineOfSight } from '../../../packages/number-game/src/line-of-sight.js';
import { isPair, pairGroupsWithOddCount } from '../../../packages/number-game/src/pair.js';
import { cellsFromRows, makeTestState } from '../../../packages/number-game/src/test-support.js';
import { describe, expect, it } from 'vitest';

function accepted(result: ReturnType<typeof applyAddNumbers>) {
  if (!result.accepted) {
    throw new Error(`Expected Add Numbers to be accepted, got ${result.reason}`);
  }
  return result;
}

describe('add-numbers', () => {
  it('add-numbers_spends_one_use_adds_the_count_after_the_last_number_pads_the_row_and_leaves_every_group_even', () => {
    const state = makeTestState({ cells: cellsFromRows(['37.37.3773', '7337......']) });
    const result = accepted(applyAddNumbers(state));
    expect(result.state.addNumbersLeft).toBe(state.addNumbersLeft - 1);
    expect(result.addedCount).toBe(countNumbersToAdd(state.cells));
    expect(result.addedCount).toBe(10);
    expect(result.state.cells).toHaveLength(30);
    const lastNumberIndex = state.cells.findLastIndex((cell) => cell !== null);
    expect(result.state.cells.slice(0, lastNumberIndex + 1)).toEqual(
      state.cells.slice(0, lastNumberIndex + 1),
    );
    const added = result.state.cells.slice(lastNumberIndex + 1).filter((cell) => cell !== null);
    expect(added).toHaveLength(result.addedCount);
    expect(added.every((digit) => digit === 3 || digit === 7)).toBe(true);
    expect(pairGroupsWithOddCount(result.state.cells)).toEqual([]);
    expect(result.state.randomState).not.toBe(state.randomState);
    expect(applyAddNumbers(state)).toEqual(result);
  });

  it('add-numbers_adds_at_least_ten_half_the_numbers_rounded_up_when_more_and_one_more_for_an_odd_group', () => {
    expect(countNumbersToAdd(cellsFromRows(['1.........']))).toBe(11);
    expect(countNumbersToAdd(cellsFromRows(['199.......']))).toBe(11);
    expect(countNumbersToAdd(cellsFromRows(['1234567891', '2345678912']))).toBe(10);
    expect(countNumbersToAdd(cellsFromRows(Array<string>(4).fill('1919191919')))).toBe(20);
    expect(countNumbersToAdd(cellsFromRows([...Array<string>(4).fill('1919191919'), '5.']))).toBe(
      21,
    );
  });

  it('add-numbers_pairs_the_first_added_digit_with_the_last_number_when_more_digits_are_added_than_odd_groups', () => {
    const rows = ['3.........', '37.37.3773'];
    for (let seed = 0; seed < 30; seed += 1) {
      const state = makeTestState({ cells: cellsFromRows(rows), randomState: seed });
      const result = accepted(applyAddNumbers(state));
      const lastNumberIndex = state.cells.findLastIndex((cell) => cell !== null);
      const lastDigit = state.cells[lastNumberIndex];
      const firstAdded = result.state.cells[lastNumberIndex + 1];
      if (
        lastDigit === null ||
        lastDigit === undefined ||
        firstAdded === null ||
        firstAdded === undefined
      ) {
        throw new Error('The board must keep its last number and add a first digit after it');
      }
      expect(isPair(lastDigit, firstAdded), `seed ${String(seed)}`).toBe(true);
      expect(
        hasLineOfSight(result.state.cells, 10, lastNumberIndex, lastNumberIndex + 1),
        `seed ${String(seed)}`,
      ).toBe(true);
    }
  });

  it('add-numbers_leaves_a_visible_pair_on_a_stuck_board_and_refuses_without_uses_or_numbers', () => {
    const stuck = makeTestState({
      cells: cellsFromRows(['1212121212', '3434343434']),
      addNumbersLeft: 1,
    });
    expect(findValidPair(stuck.cells, 10)).toBeNull();
    const result = accepted(applyAddNumbers(stuck));
    expect(findValidPair(result.state.cells, 10)).not.toBeNull();
    expect(countNumbers(result.state.cells)).toBeGreaterThan(countNumbers(stuck.cells));

    expect(applyAddNumbers({ ...stuck, addNumbersLeft: 0 })).toEqual({
      accepted: false,
      reason: 'no-uses-left',
    });
    expect(() => applyAddNumbers(makeTestState({ cells: [] }))).toThrow('at least one number');
  });
});
