import { clearPair, countNumbers } from './board.js';
import type { Cell } from './cell.js';
import { findAllValidPairs, type CellPair } from './find-pair.js';

const MAX_PROBE_PASSES = 8;
const MAX_PROBE_BUDGET = 2000;
const MIN_PROBE_BUDGET = 200;
const PROBE_BUDGET_DIVISOR = 10;
const PROBE_ROTATION_STEP = 7;

function reorderPairs(pairs: readonly CellPair[], pass: number): readonly CellPair[] {
  if (pass === 0 || pairs.length <= 1) {
    return pairs;
  }
  if (pass === 1) {
    return [...pairs].reverse();
  }
  const offset = (pass * PROBE_ROTATION_STEP) % pairs.length;
  return [...pairs.slice(offset), ...pairs.slice(0, offset)];
}

export function findFewestNumbersLeft(
  cells: readonly Cell[],
  width: number,
  boardBudget: number,
): number {
  let fewestNumbersLeft = countNumbers(cells);
  let remainingBudget = boardBudget;

  const runSearchPass = (passBudget: number, pass: number): boolean => {
    const seenBoards = new Set<string>();

    const searchFrom = (currentCells: readonly Cell[]): void => {
      if (fewestNumbersLeft === 0 || seenBoards.size >= passBudget) {
        return;
      }
      const boardKey = currentCells.map((cell) => cell ?? '.').join('');
      if (seenBoards.has(boardKey)) {
        return;
      }
      seenBoards.add(boardKey);
      fewestNumbersLeft = Math.min(fewestNumbersLeft, countNumbers(currentCells));
      for (const pair of reorderPairs(findAllValidPairs(currentCells, width), pass)) {
        searchFrom(clearPair(currentCells, width, pair.firstIndex, pair.secondIndex).cells);
      }
    };

    searchFrom(cells);
    remainingBudget -= seenBoards.size;
    return seenBoards.size < passBudget;
  };

  const probeBudget = Math.min(MAX_PROBE_BUDGET, Math.floor(boardBudget / PROBE_BUDGET_DIVISOR));
  if (probeBudget >= MIN_PROBE_BUDGET) {
    for (
      let pass = 0;
      pass < MAX_PROBE_PASSES && fewestNumbersLeft > 0 && remainingBudget > probeBudget;
      pass += 1
    ) {
      if (runSearchPass(probeBudget, pass)) {
        return fewestNumbersLeft;
      }
    }
  }

  if (fewestNumbersLeft > 0 && remainingBudget > 0) {
    runSearchPass(remainingBudget, 0);
  }

  return fewestNumbersLeft;
}
