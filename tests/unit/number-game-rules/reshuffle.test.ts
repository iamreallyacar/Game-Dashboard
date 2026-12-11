import {
  applyMatch,
  applyMove,
  applyReshuffle,
  BOARD_WIDTH,
  createGame,
  DIFFICULTY_IDS,
  GAME_STATE_UPGRADES,
  isGameOver,
  isStuck,
  parseGameState,
  SUMMARY_DETAILS_UPGRADES,
  type Cell,
  type GameState,
} from '@local/number-game';
import { findAllValidPairs } from '../../../packages/number-game/src/find-pair.js';
import { advanceStage } from '../../../packages/number-game/src/stage-clear.js';
import { cellsFromRows, makeTestState } from '../../../packages/number-game/src/test-support.js';
import { describe, expect, it } from 'vitest';

const NO_PAIR_ROWS_16 = ['7495145326', '183627....'];
const PAIR_GROUPS: readonly (readonly [number, number | null])[] = [
  [1, 9],
  [2, 8],
  [3, 7],
  [4, 6],
  [5, null],
];

function state(cells: readonly Cell[], overrides: Partial<GameState> = {}): GameState {
  return makeTestState({ cells, reshuffleLeft: 1, ...overrides });
}

function digitCounts(cells: readonly Cell[]): ReadonlyMap<number, number> {
  const counts = new Map<number, number>();
  for (const cell of cells) {
    if (cell !== null) {
      counts.set(cell, (counts.get(cell) ?? 0) + 1);
    }
  }
  return counts;
}

function numbersOn(cells: readonly Cell[]): readonly number[] {
  return cells.filter((cell): cell is Exclude<Cell, null> => cell !== null);
}

/** The largest number of pairs the digits can form, ignoring where they sit on the board. */
function largestPairCount(cells: readonly Cell[]): number {
  const counts = digitCounts(cells);
  let total = 0;
  for (const [first, second] of PAIR_GROUPS) {
    const firstCount = counts.get(first) ?? 0;
    const secondCount = second === null ? 0 : (counts.get(second) ?? 0);
    total += Math.floor((firstCount + secondCount) / 2);
  }
  return total;
}

/** The largest number of visible pairs that share no cell. */
function largestDisjointVisiblePairCount(cells: readonly Cell[]): number {
  const pairs = findAllValidPairs(cells, BOARD_WIDTH);
  let best = 0;
  function search(index: number, used: ReadonlySet<number>, count: number): void {
    if (count + (pairs.length - index) <= best) {
      return;
    }
    if (index === pairs.length) {
      best = Math.max(best, count);
      return;
    }
    const pair = pairs[index];
    if (pair !== undefined && !used.has(pair.firstIndex) && !used.has(pair.secondIndex)) {
      const nextUsed = new Set(used);
      nextUsed.add(pair.firstIndex);
      nextUsed.add(pair.secondIndex);
      search(index + 1, nextUsed, count + 1);
    }
    search(index + 1, used, count);
  }
  search(0, new Set(), 0);
  return best;
}

function acceptReshuffle(current: GameState): GameState {
  const result = applyReshuffle(current);
  if (!result.accepted) {
    throw new Error(`Reshuffle was refused with ${result.reason}`);
  }
  return result.state;
}

describe('new-game', () => {
  it('new-game_creates_one_reshuffle_use_on_easy_normal_and_hard', () => {
    for (const difficulty of DIFFICULTY_IDS) {
      expect(createGame({ difficulty, seed: 12345 }).reshuffleLeft, difficulty).toBe(1);
    }
  });
});

describe('parse-game-state', () => {
  it('parse-game-state_accepts_a_reshuffle_use_of_zero_or_one', () => {
    const stored = state(cellsFromRows(['11........']));
    expect(parseGameState({ ...stored, reshuffleLeft: 0 }).reshuffleLeft).toBe(0);
    expect(parseGameState({ ...stored, reshuffleLeft: 1 }).reshuffleLeft).toBe(1);
  });

  it('parse-game-state_rejects_a_missing_or_invalid_reshuffle_use', () => {
    const stored = state(cellsFromRows(['11........']));
    const withoutUse = {
      cells: stored.cells,
      score: stored.score,
      stage: stored.stage,
      difficulty: stored.difficulty,
      addNumbersLeft: stored.addNumbersLeft,
      hintsLeft: stored.hintsLeft,
      randomState: stored.randomState,
    };
    expect(() => parseGameState(withoutUse)).toThrow();
    for (const reshuffleLeft of [-1, 0.5, 2, '1', null]) {
      expect(
        () => parseGameState({ ...withoutUse, reshuffleLeft }),
        String(reshuffleLeft),
      ).toThrow();
    }
  });
});

describe('stored-format-upgrades', () => {
  it('stored-format-upgrades_gives_an_older_save_one_reshuffle_use_and_keeps_the_rest_of_the_state', () => {
    expect(GAME_STATE_UPGRADES).toHaveLength(2);
    expect(SUMMARY_DETAILS_UPGRADES).toHaveLength(1);

    const versionTwoState = {
      cells: cellsFromRows(['11........']),
      score: 40,
      stage: 2,
      difficulty: 'normal',
      addNumbersLeft: 3,
      hintsLeft: 2,
      randomState: 99,
    };
    const secondStep = GAME_STATE_UPGRADES[1];
    if (secondStep === undefined) {
      throw new Error('The Number Game must add a Reshuffle upgrade step');
    }
    expect(secondStep(versionTwoState)).toEqual({ ...versionTwoState, reshuffleLeft: 1 });
    expect(() => secondStep(null)).toThrow();

    const upgraded = GAME_STATE_UPGRADES.reduce<unknown>((value, upgrade) => upgrade(value), {
      width: 10,
      ...versionTwoState,
    });
    expect(upgraded).toEqual({ ...versionTwoState, reshuffleLeft: 1 });
  });
});

describe('reshuffle-arrangement', () => {
  it('reshuffle-arrangement_keeps_every_digit_and_fills_the_board_in_reading_order', () => {
    const before = state(cellsFromRows(NO_PAIR_ROWS_16), { stage: 2, score: 40 });
    expect(findAllValidPairs(before.cells, BOARD_WIDTH)).toEqual([]);
    const after = acceptReshuffle(before).cells;

    expect(after).toHaveLength(20);
    expect(numbersOn(after)).toHaveLength(16);
    expect(digitCounts(after)).toEqual(digitCounts(before.cells));
    for (let index = 0; index < 16; index += 1) {
      expect(after[index], `cell ${String(index)}`).not.toBeNull();
    }
    for (let index = 16; index < 20; index += 1) {
      expect(after[index], `cell ${String(index)}`).toBeNull();
    }

    const fourNumbers = acceptReshuffle(state(cellsFromRows(['3737......']))).cells;
    expect(fourNumbers).toHaveLength(10);
    expect(fourNumbers.slice(0, 4).every((cell) => cell !== null)).toBe(true);
    expect(fourNumbers.slice(4).every((cell) => cell === null)).toBe(true);

    const twoNumbers = acceptReshuffle(state(cellsFromRows(['37........']))).cells;
    expect(twoNumbers).toHaveLength(10);
    expect(twoNumbers.slice(0, 2).every((cell) => cell !== null)).toBe(true);
    expect(twoNumbers.slice(2).every((cell) => cell === null)).toBe(true);
  });

  it('reshuffle-arrangement_places_the_required_pairs_in_line_of_sight', () => {
    const cases = [
      { rows: NO_PAIR_ROWS_16, expectedNumbers: 16 },
      { rows: ['3737......'], expectedNumbers: 4 },
      { rows: ['37........'], expectedNumbers: 2 },
    ] as const;
    for (const { rows, expectedNumbers } of cases) {
      const before = state(cellsFromRows(rows));
      const after = acceptReshuffle(before);
      expect(numbersOn(after.cells)).toHaveLength(expectedNumbers);
      expect(largestDisjointVisiblePairCount(after.cells), rows.join('/')).toBeGreaterThanOrEqual(
        Math.min(3, largestPairCount(before.cells)),
      );
    }

    const unpaired = state(cellsFromRows(['1234......']));
    const unpairedAfter = acceptReshuffle(unpaired);
    expect(largestPairCount(unpaired.cells)).toBe(0);
    expect(findAllValidPairs(unpairedAfter.cells, BOARD_WIDTH)).toEqual([]);
    expect([...numbersOn(unpairedAfter.cells)].sort()).toEqual([1, 2, 3, 4]);
  });

  it('reshuffle-arrangement_returns_the_same_board_and_state_for_the_same_starting_state', () => {
    const before = state(cellsFromRows(NO_PAIR_ROWS_16), { stage: 2 });
    expect(applyReshuffle(before)).toEqual(applyReshuffle(before));
  });
});

describe('reshuffle', () => {
  it('reshuffle_spends_the_one_use_without_clearing_or_rescoring', () => {
    const before = state(cellsFromRows(NO_PAIR_ROWS_16), {
      stage: 2,
      score: 1250,
      addNumbersLeft: 3,
      hintsLeft: 2,
    });
    const after = acceptReshuffle(before);

    expect(after.reshuffleLeft).toBe(0);
    expect(after.score).toBe(before.score);
    expect(after.stage).toBe(before.stage);
    expect(after.difficulty).toBe(before.difficulty);
    expect(after.addNumbersLeft).toBe(before.addNumbersLeft);
    expect(after.hintsLeft).toBe(before.hintsLeft);
    expect(digitCounts(after.cells)).toEqual(digitCounts(before.cells));
    expect(numbersOn(after.cells)).toHaveLength(numbersOn(before.cells).length);
  });

  it('reshuffle_refuses_when_the_use_is_spent_and_throws_on_an_empty_board', () => {
    const spent = state(cellsFromRows(['3737......']), { reshuffleLeft: 0 });
    expect(applyReshuffle(spent)).toEqual({ accepted: false, reason: 'no-uses-left' });
    expect(spent.cells).toEqual(cellsFromRows(['3737......']));

    expect(() => applyReshuffle(state([]))).toThrow();
  });

  it('reshuffle_SYS_11_keeps_the_pair_and_line_of_sight_rules_for_the_rearranged_digits', () => {
    const after = acceptReshuffle(state(cellsFromRows(NO_PAIR_ROWS_16)));
    const pair = findAllValidPairs(after.cells, BOARD_WIDTH)[0];
    if (pair === undefined) {
      throw new Error('The rearranged board must put pairs in line of sight');
    }
    const matched = applyMatch(after, pair.firstIndex, pair.secondIndex);
    expect(matched.accepted).toBe(true);
    if (matched.accepted) {
      expect(matched.state.score).toBe(after.score + 10);
      expect(matched.state.cells[pair.firstIndex]).toBeNull();
      expect(matched.state.cells[pair.secondIndex]).toBeNull();
      expect(matched.state.stage).toBe(after.stage);
    }
  });
});

describe('move', () => {
  it('move_dispatches_match_add_numbers_hint_and_reshuffle_moves', () => {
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
    expect(
      applyMove(state(cellsFromRows(['1234567891', '2345678912'])), { type: 'add-numbers' }),
    ).toMatchObject({ accepted: true, state: { addNumbersLeft: 4 } });
    expect(applyMove(state(cellsFromRows(['3737......'])), { type: 'reshuffle' })).toMatchObject({
      accepted: true,
      state: { reshuffleLeft: 0 },
    });
  });
});

describe('stage-clear', () => {
  it('stage-clear_keeps_reshuffle_as_it_was_while_resetting_add_numbers_and_hints', () => {
    const spent = state([], {
      stage: 3,
      reshuffleLeft: 0,
      addNumbersLeft: 0,
      hintsLeft: 0,
    });
    const next = advanceStage(spent);
    expect(next.stage).toBe(4);
    expect(next.reshuffleLeft).toBe(0);
    expect(next.addNumbersLeft).toBe(5);
    expect(next.hintsLeft).toBe(3);

    const unused = state([], { stage: 1, reshuffleLeft: 1 });
    expect(advanceStage(unused).reshuffleLeft).toBe(1);
  });
});

describe('find-pair', () => {
  it('find-pair_reports_stuck_until_both_add_numbers_and_reshuffle_are_spent', () => {
    const noPair = cellsFromRows(['1212121212', '3434343434']);
    expect(
      isStuck(state(cellsFromRows(['55........']), { addNumbersLeft: 2, reshuffleLeft: 1 })),
    ).toBe(false);
    expect(isStuck(state(noPair, { addNumbersLeft: 2, reshuffleLeft: 0 }))).toBe(true);
    expect(isStuck(state(noPair, { addNumbersLeft: 0, reshuffleLeft: 1 }))).toBe(true);
    expect(isStuck(state(noPair, { addNumbersLeft: 0, reshuffleLeft: 0 }))).toBe(false);
    expect(isGameOver(state(noPair, { addNumbersLeft: 2, reshuffleLeft: 1 }))).toBe(false);
    expect(isGameOver(state(noPair, { addNumbersLeft: 0, reshuffleLeft: 1 }))).toBe(false);
    expect(isGameOver(state(noPair, { addNumbersLeft: 0, reshuffleLeft: 0 }))).toBe(true);
    expect(
      isGameOver(state(cellsFromRows(['55........']), { addNumbersLeft: 0, reshuffleLeft: 0 })),
    ).toBe(false);
  });
});
