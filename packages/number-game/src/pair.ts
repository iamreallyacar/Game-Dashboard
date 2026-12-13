import { DIGITS, type Cell, type Digit } from './cell.js';

const PAIR_SUM = 10;

export function isPair(first: Digit, second: Digit): boolean {
  return first === second || first + second === PAIR_SUM;
}

export function pairPartners(digit: Digit): Digit[] {
  return DIGITS.filter((candidate) => isPair(digit, candidate));
}

export const PAIR_GROUP_LEADERS: readonly Digit[] = [1, 2, 3, 4, 5];

export function pairGroupsWithOddCount(cells: readonly Cell[]): Digit[][] {
  return PAIR_GROUP_LEADERS.map(pairPartners).filter(
    (group) => cells.filter((cell) => cell !== null && group.includes(cell)).length % 2 === 1,
  );
}

export function pairGroupNumberOf(digit: Digit): number {
  return Math.min(digit, PAIR_SUM - digit);
}
