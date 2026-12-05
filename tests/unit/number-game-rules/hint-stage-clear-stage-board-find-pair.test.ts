import { createGame, isGameOver, isStuck, type Cell } from '@local/number-game';
import { findAllValidPairs, findValidPair } from '../../../packages/number-game/src/find-pair.js';
import { applyHint } from '../../../packages/number-game/src/hint.js';
import { clearPair } from '../../../packages/number-game/src/board.js';
import { isPair } from '../../../packages/number-game/src/pair.js';
import { hasLineOfSight } from '../../../packages/number-game/src/line-of-sight.js';
import {
  generateStageBoard,
  generateStageBoardWithPlan,
} from '../../../packages/number-game/src/stage-board.js';
import {
  DIFFICULTY_IDS,
  DIFFICULTY_PRESETS,
} from '../../../packages/number-game/src/difficulty.js';
import { advanceStage } from '../../../packages/number-game/src/stage-clear.js';
import { cellsFromRows, makeTestState } from '../../../packages/number-game/src/test-support.js';
import { describe, expect, it } from 'vitest';

describe('hint', () => {
  it('hint_returns_a_visible_pair_spends_one_hint_keeps_unlimited_hints_and_refuses_without_spending', () => {
    const state = makeTestState({ cells: cellsFromRows(['55........']), hintsLeft: 2 });
    const result = applyHint(state);
    expect(result).toEqual({
      accepted: true,
      state: { ...state, hintsLeft: 1 },
      pair: { firstIndex: 0, secondIndex: 1 },
    });

    const easy = makeTestState({
      cells: cellsFromRows(['55........']),
      difficulty: 'easy',
      hintsLeft: 'unlimited',
    });
    const easyResult = applyHint(easy);
    expect(easyResult.accepted && easyResult.state.hintsLeft).toBe('unlimited');

    expect(applyHint({ ...state, hintsLeft: 0 })).toEqual({
      accepted: false,
      reason: 'no-hints-left',
    });
    const noPair = makeTestState({
      cells: cellsFromRows(['1212121212', '3434343434']),
      hintsLeft: 1,
    });
    expect(applyHint(noPair)).toEqual({ accepted: false, reason: 'no-pair-available' });
  });
});

describe('stage-clear', () => {
  it('stage-clear_adds_five_hundred_times_the_cleared_stage_advances_fills_a_board_and_resets_uses_and_hints', () => {
    const state = makeTestState({
      cells: [],
      stage: 4,
      score: 40,
      difficulty: 'hard',
      addNumbersLeft: 0,
      hintsLeft: 0,
    });
    const next = advanceStage(state);
    expect(next.score).toBe(40 + 2000);
    expect(next.stage).toBe(5);
    expect(next.cells).toHaveLength(100);
    expect(next.cells.every((cell) => cell !== null)).toBe(true);
    expect(next.addNumbersLeft).toBe(DIFFICULTY_PRESETS.hard.addNumbersUsesPerStage);
    expect(next.hintsLeft).toBe(DIFFICULTY_PRESETS.hard.hintsPerStage);
    expect(next.randomState).not.toBe(state.randomState);
    expect(() => advanceStage(makeTestState({ cells: cellsFromRows(['1.........']) }))).toThrow(
      'numbers are left',
    );
  });
});

describe('stage-board', () => {
  function playPlannedBoard(
    cells: readonly Cell[],
    plan: readonly { readonly firstIndex: number; readonly secondIndex: number }[],
  ): void {
    let currentCells = [...cells];
    let startingRowOfCurrentRow = Array.from({ length: currentCells.length / 10 }, (_, row) => row);
    for (const { firstIndex, secondIndex } of plan) {
      const currentIndexOf = (startingIndex: number): number =>
        startingRowOfCurrentRow.indexOf(Math.floor(startingIndex / 10)) * 10 + (startingIndex % 10);
      const currentFirst = currentIndexOf(firstIndex);
      const currentSecond = currentIndexOf(secondIndex);
      const first = currentCells[currentFirst];
      const second = currentCells[currentSecond];
      expect(first === null || first === undefined || second === null || second === undefined).toBe(
        false,
      );
      if (first === null || first === undefined || second === null || second === undefined) {
        throw new Error('A planned pair must still hold its numbers');
      }
      expect(isPair(first, second)).toBe(true);
      expect(hasLineOfSight(currentCells, 10, currentFirst, currentSecond)).toBe(true);
      const cleared = currentCells.map((cell, index) =>
        index === currentFirst || index === currentSecond ? null : cell,
      );
      startingRowOfCurrentRow = startingRowOfCurrentRow.filter((_, row) =>
        cleared.slice(row * 10, (row + 1) * 10).some((cell) => cell !== null),
      );
      currentCells = clearPair(currentCells, 10, currentFirst, currentSecond).cells;
    }
    expect(currentCells).toEqual([]);
  }

  it('stage-board_starts_a_clearable_board_with_the_opening_pair_count_and_the_same_board_for_the_same_seed', () => {
    for (const difficulty of DIFFICULTY_IDS) {
      const preset = DIFFICULTY_PRESETS[difficulty];
      const first = generateStageBoardWithPlan(10, preset, 12345);
      const second = generateStageBoardWithPlan(10, preset, 12345);
      expect(second).toEqual(first);
      const openPairs = findAllValidPairs(first.value.cells, 10).length;
      expect(openPairs).toBeGreaterThanOrEqual(preset.startingOpenPairsRange.min);
      expect(openPairs).toBeLessThanOrEqual(preset.startingOpenPairsRange.max);
      playPlannedBoard(first.value.cells, first.value.plan);

      const fromCreate = createGame({ difficulty, seed: 12345 });
      expect(fromCreate.cells).toEqual(first.value.cells);
      expect(fromCreate.randomState).toBe(first.randomState);
      expect(generateStageBoard(10, preset, 12345)).toEqual({
        value: first.value.cells,
        randomState: first.randomState,
      });
    }
  });
});

describe('find-pair', () => {
  it('find-pair_returns_the_first_visible_pair_lists_every_pair_and_distinguishes_stuck_from_game_over', () => {
    const cells = cellsFromRows(['123', '4.8', '7..']);
    expect(findValidPair(cells, 3)).toEqual({ firstIndex: 1, secondIndex: 5 });
    expect(findAllValidPairs(cells, 3)).toEqual([
      { firstIndex: 1, secondIndex: 5 },
      { firstIndex: 2, secondIndex: 6 },
    ]);

    const noPair = cellsFromRows(['1212121212', '3434343434']);
    expect(isStuck(makeTestState({ cells: noPair, addNumbersLeft: 1 }))).toBe(true);
    expect(isGameOver(makeTestState({ cells: noPair, addNumbersLeft: 1 }))).toBe(false);
    expect(isStuck(makeTestState({ cells: noPair, addNumbersLeft: 0 }))).toBe(false);
    expect(isGameOver(makeTestState({ cells: noPair, addNumbersLeft: 0 }))).toBe(true);
    expect(
      isGameOver(makeTestState({ cells: cellsFromRows(['55........']), addNumbersLeft: 0 })),
    ).toBe(false);
  });
});
