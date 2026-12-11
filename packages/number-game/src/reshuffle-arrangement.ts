import { padToFullRows } from './board.js';
import type { Cell, Digit } from './cell.js';
import { BOARD_WIDTH } from './game-state.js';
import { PAIR_GROUP_LEADERS, pairGroupNumberOf } from './pair.js';
import { shuffleRandomItems, type RandomDraw, type RandomState } from '@local/seeded-random';

/**
 * Arranges the digits still on the board in reading order from row 1 column 1, with no empty cells
 * between them. The seeded shuffle decides the order, and each pair group's digits are then placed
 * two at a time, so those pairs sit beside each other and keep line of sight.
 */
export function arrangeRemainingDigits(
  randomState: RandomState,
  digits: readonly Digit[],
): RandomDraw<Cell[]> {
  const shuffled = shuffleRandomItems(randomState, digits);
  const digitsByGroup = new Map<number, Digit[]>();
  for (const digit of shuffled.value) {
    const groupNumber = pairGroupNumberOf(digit);
    const groupDigits = digitsByGroup.get(groupNumber);
    if (groupDigits === undefined) {
      digitsByGroup.set(groupNumber, [digit]);
    } else {
      groupDigits.push(digit);
    }
  }

  const arranged: Digit[] = [];
  const leftovers: Digit[] = [];
  for (const groupNumber of PAIR_GROUP_LEADERS) {
    const groupDigits = digitsByGroup.get(groupNumber) ?? [];
    let index = 0;
    for (; index + 1 < groupDigits.length; index += 2) {
      const first = groupDigits[index];
      const second = groupDigits[index + 1];
      if (first === undefined || second === undefined) {
        throw new Error(`Pair group ${String(groupNumber)} is missing a digit`);
      }
      arranged.push(first, second);
    }
    if (index < groupDigits.length) {
      const leftover = groupDigits[index];
      if (leftover === undefined) {
        throw new Error(`Pair group ${String(groupNumber)} is missing its leftover digit`);
      }
      leftovers.push(leftover);
    }
  }
  arranged.push(...leftovers);
  return { value: padToFullRows(arranged, BOARD_WIDTH), randomState: shuffled.randomState };
}
