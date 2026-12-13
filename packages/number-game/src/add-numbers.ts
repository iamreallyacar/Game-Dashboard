import { buildAddedNumbersCandidate } from './added-numbers-candidate.js';
import { countNumbers, padToFullRows } from './board.js';
import type { Cell, Digit } from './cell.js';
import { findFewestNumbersLeft } from './clear-search.js';
import { BOARD_WIDTH, type GameState } from './game-state.js';
import { pairGroupsWithOddCount } from './pair.js';
import type { RandomDraw, RandomState } from '@local/seeded-random';

const ADD_NUMBERS_AIM_CHANCE = 0.5;

const MIN_NUMBERS_TO_ADD = BOARD_WIDTH;

const SMALL_BOARD_NUMBER_LIMIT = 20;

const SMALL_BOARD_CANDIDATE_COUNT = 8;

const SMALL_BOARD_SEARCH_BUDGET = 2000;

export type AddNumbersRefusal = 'no-uses-left';

export type AddNumbersResult =
  | { readonly accepted: true; readonly state: GameState; readonly addedCount: number }
  | { readonly accepted: false; readonly reason: AddNumbersRefusal };

export function countNumbersToAdd(cells: readonly Cell[]): number {
  const halfCount = Math.ceil(countNumbers(cells) / 2);
  const oddGroupCount = pairGroupsWithOddCount(cells).length;
  const count = Math.max(halfCount, MIN_NUMBERS_TO_ADD);
  return count + ((count - oddGroupCount) % 2);
}

function chooseAddedNumbers(state: GameState): RandomDraw<Digit[]> {
  const count = countNumbersToAdd(state.cells);
  const lastNumberIndex = state.cells.findLastIndex((cell) => cell !== null);
  const cellsUpToLastNumber = state.cells.slice(0, lastNumberIndex + 1);
  const buildCandidate = (randomState: RandomState): RandomDraw<Digit[]> =>
    buildAddedNumbersCandidate(
      randomState,
      state.cells,
      BOARD_WIDTH,
      count,
      ADD_NUMBERS_AIM_CHANCE,
    );

  if (countNumbers(state.cells) > SMALL_BOARD_NUMBER_LIMIT) {
    return buildCandidate(state.randomState);
  }
  let bestDigits: Digit[] | null = null;
  let fewestNumbersLeft = Infinity;
  let currentState = state.randomState;
  for (let attempt = 0; attempt < SMALL_BOARD_CANDIDATE_COUNT && fewestNumbersLeft > 0; attempt++) {
    const candidate = buildCandidate(currentState);
    currentState = candidate.randomState;
    const numbersLeft = findFewestNumbersLeft(
      [...cellsUpToLastNumber, ...candidate.value],
      BOARD_WIDTH,
      SMALL_BOARD_SEARCH_BUDGET,
    );
    if (numbersLeft < fewestNumbersLeft) {
      fewestNumbersLeft = numbersLeft;
      bestDigits = candidate.value;
    }
  }
  if (bestDigits === null) {
    throw new Error('Add Numbers must try at least one set of added numbers');
  }
  return { value: bestDigits, randomState: currentState };
}

export function applyAddNumbers(state: GameState): AddNumbersResult {
  if (state.addNumbersLeft <= 0) {
    return { accepted: false, reason: 'no-uses-left' };
  }
  if (countNumbers(state.cells) === 0) {
    throw new Error('Add Numbers needs at least one number on the board');
  }
  const draw = chooseAddedNumbers(state);
  const lastNumberIndex = state.cells.findLastIndex((cell) => cell !== null);
  const cellsUpToLastNumber = state.cells.slice(0, lastNumberIndex + 1);
  return {
    accepted: true,
    state: {
      ...state,
      cells: padToFullRows([...cellsUpToLastNumber, ...draw.value], BOARD_WIDTH),
      addNumbersLeft: state.addNumbersLeft - 1,
      randomState: draw.randomState,
    },
    addedCount: draw.value.length,
  };
}
