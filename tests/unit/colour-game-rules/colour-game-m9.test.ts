import {
  BOARD_CELL_COUNT,
  BOARD_WIDTH,
  COLOUR_DEFINITIONS,
  CURRENT_GAME_STATE_VERSION,
  CURRENT_SUMMARY_DETAILS_VERSION,
  DIFFICULTY_IDS,
  DIFFICULTY_PRESETS,
  GAME_STATE_UPGRADES,
  SUMMARY_DETAILS_UPGRADES,
  columnOf,
  createGame,
  isColourId,
  isDifficultyId,
  parseGameState,
  parseSummaryDetails,
  rowOf,
  summarizeGame,
  type ColourId,
  type DifficultyId,
  type GameState,
} from '@local/colour-game';
import {
  createRandomState,
  drawRandomItem,
  isRandomState,
  type RandomState,
} from '@local/seeded-random';
import { describe, expect, it } from 'vitest';

const ALL_COLOURS: readonly ColourId[] = ['red', 'blue', 'green', 'yellow', 'purple'];

const EXPECTED_COLOURS: Readonly<
  Record<ColourId, { readonly name: string; readonly symbol: string; readonly symbolLabel: string }>
> = {
  red: { name: 'Red', symbol: '●', symbolLabel: 'filled circle' },
  blue: { name: 'Blue', symbol: '▲', symbolLabel: 'filled triangle' },
  green: { name: 'Green', symbol: '■', symbolLabel: 'filled square' },
  yellow: { name: 'Yellow', symbol: '★', symbolLabel: 'filled star' },
  purple: { name: 'Purple', symbol: '◆', symbolLabel: 'filled diamond' },
};

const EXPECTED_PRESET_COLOURS: Readonly<Record<DifficultyId, readonly ColourId[]>> = {
  easy: ['red', 'blue', 'green'],
  normal: ['red', 'blue', 'green', 'yellow'],
  hard: ['red', 'blue', 'green', 'yellow', 'purple'],
};

function fullBoard(colour: ColourId = 'red'): readonly ColourId[] {
  return Array.from({ length: 100 }, () => colour);
}

function validState(overrides: Partial<GameState> = {}): GameState {
  return {
    cells: fullBoard(),
    score: 0,
    tilesLeft: 100,
    difficulty: 'normal',
    randomState: 12345,
    ...overrides,
  };
}

function hasSideTouchingGroup(cells: readonly (ColourId | null)[], width: number): boolean {
  for (let index = 0; index < cells.length; index += 1) {
    const colour = cells[index];
    const row = Math.floor(index / width);
    const column = index % width;
    if (column + 1 < width && cells[index + 1] === colour) {
      return true;
    }
    if (row + 1 < width && cells[index + width] === colour) {
      return true;
    }
  }
  return false;
}

interface DrawnBoard {
  readonly cells: readonly ColourId[];
  readonly randomState: RandomState;
}

function drawBoard(randomState: RandomState, colours: readonly ColourId[]): DrawnBoard {
  const cells: ColourId[] = [];
  let currentState = randomState;
  for (let index = 0; index < 100; index += 1) {
    const draw = drawRandomItem(currentState, colours);
    cells.push(draw.value);
    currentState = draw.randomState;
  }
  return { cells, randomState: currentState };
}

function expectedStartingBoard(difficulty: DifficultyId, seed: number): DrawnBoard {
  const colours = EXPECTED_PRESET_COLOURS[difficulty];
  let board = drawBoard(createRandomState(seed), colours);
  while (!hasSideTouchingGroup(board.cells, 10)) {
    board = drawBoard(board.randomState, colours);
  }
  return board;
}

describe('board', () => {
  it('board_reports_a_fixed_10_by_10_board_and_converts_indexes_to_rows_and_columns', () => {
    expect(BOARD_WIDTH).toBe(10);
    expect(BOARD_CELL_COUNT).toBe(100);
    expect(rowOf(0, 10)).toBe(0);
    expect(columnOf(0, 10)).toBe(0);
    expect(rowOf(9, 10)).toBe(0);
    expect(columnOf(9, 10)).toBe(9);
    expect(rowOf(10, 10)).toBe(1);
    expect(columnOf(10, 10)).toBe(0);
    expect(rowOf(99, 10)).toBe(9);
    expect(columnOf(99, 10)).toBe(9);
  });
});

describe('colour-set', () => {
  it('colour-set_defines_five_unique_colours_and_reports_known_and_unknown_ids', () => {
    const names = new Set<string>();
    const symbols = new Set<string>();
    const symbolLabels = new Set<string>();
    for (const colourId of ALL_COLOURS) {
      const definition = COLOUR_DEFINITIONS[colourId];
      expect(definition, colourId).toMatchObject({
        id: colourId,
        ...EXPECTED_COLOURS[colourId],
      });
      names.add(definition.name);
      symbols.add(definition.symbol);
      symbolLabels.add(definition.symbolLabel);
    }
    expect(names.size).toBe(5);
    expect(symbols.size).toBe(5);
    expect(symbolLabels.size).toBe(5);
    expect(isColourId('red')).toBe(true);
    expect(isColourId('purple')).toBe(true);
    expect(isColourId('orange')).toBe(false);
    expect(isColourId(null)).toBe(false);
  });
});

describe('difficulty', () => {
  it('difficulty_lists_easy_normal_hard_with_three_four_five_colours_and_guards_known_ids', () => {
    expect(DIFFICULTY_IDS).toEqual(['easy', 'normal', 'hard']);
    for (const difficulty of DIFFICULTY_IDS) {
      expect(DIFFICULTY_PRESETS[difficulty].colours).toEqual(EXPECTED_PRESET_COLOURS[difficulty]);
    }
    expect(DIFFICULTY_PRESETS.easy.colours).toHaveLength(3);
    expect(DIFFICULTY_PRESETS.normal.colours).toHaveLength(4);
    expect(DIFFICULTY_PRESETS.hard.colours).toHaveLength(5);
    expect(isDifficultyId('easy')).toBe(true);
    expect(isDifficultyId('hard')).toBe(true);
    expect(isDifficultyId('extreme')).toBe(false);
    expect(isDifficultyId(3)).toBe(false);
  });
});

describe('stored-format-upgrades', () => {
  it('stored-format-upgrades_keeps_version_one_state_and_details_and_reports_format_version_one', () => {
    expect(CURRENT_GAME_STATE_VERSION).toBe(1);
    expect(CURRENT_SUMMARY_DETAILS_VERSION).toBe(1);
    expect(GAME_STATE_UPGRADES).toHaveLength(0);
    expect(SUMMARY_DETAILS_UPGRADES).toHaveLength(0);
    expect(parseGameState(validState())).toEqual(validState());
    expect(parseSummaryDetails({ tilesLeft: 37 })).toEqual({ tilesLeft: 37 });
  });
});

const DIFFICULTIES: readonly DifficultyId[] = ['easy', 'normal', 'hard'];

describe('new-game', () => {
  it('new-game_creates_a_full_board_from_the_preset_with_the_following_generator_state', () => {
    for (const difficulty of DIFFICULTIES) {
      const state = createGame({ difficulty, seed: 12345 });
      expect(state.cells).toHaveLength(100);
      expect(state.score).toBe(0);
      expect(state.tilesLeft).toBe(100);
      expect(state.difficulty).toBe(difficulty);
      expect(isRandomState(state.randomState)).toBe(true);
      for (const cell of state.cells) {
        expect(DIFFICULTY_PRESETS[difficulty].colours).toContain(cell);
      }
      const expected = expectedStartingBoard(difficulty, 12345);
      expect(state.cells).toEqual(expected.cells);
      expect(state.randomState).toBe(expected.randomState);
      expect(state.randomState).not.toBe(createRandomState(12345));
    }
  });

  it('new-game_gives_the_same_board_for_the_same_seed_and_difficulty', () => {
    for (const difficulty of DIFFICULTIES) {
      const first = createGame({ difficulty, seed: 987654 });
      const second = createGame({ difficulty, seed: 987654 });
      expect(second).toEqual(first);
      expect(second.cells).toEqual(first.cells);
      expect(second.randomState).toBe(first.randomState);
    }
    expect(createGame({ difficulty: 'hard', seed: 1 }).cells).not.toEqual(
      createGame({ difficulty: 'hard', seed: 2 }).cells,
    );
  });

  it('new-game_keeps_a_side_touching_group_of_two_or_more_across_many_seeds_on_each_preset', () => {
    for (const difficulty of DIFFICULTIES) {
      for (let seed = 1; seed <= 100; seed += 1) {
        const state = createGame({ difficulty, seed });
        expect(
          hasSideTouchingGroup(state.cells, 10),
          `${difficulty} seed ${String(seed)} must hold a side-touching group`,
        ).toBe(true);
      }
    }
  });
});

describe('parse-game-state', () => {
  it('parse-game-state_accepts_a_valid_state_and_rejects_every_invalid_stored_value', () => {
    expect(parseGameState(validState())).toEqual(validState());

    const invalidValues: readonly unknown[] = [
      { ...validState(), extra: true },
      { ...validState(), cells: fullBoard().slice(1) },
      { ...validState(), cells: [...fullBoard().slice(1), 'orange'] },
      { ...validState(), score: -1 },
      { ...validState(), score: 1.5 },
      { ...validState(), tilesLeft: -1 },
      { ...validState(), tilesLeft: 101 },
      { ...validState(), tilesLeft: 99 },
      { ...validState(), tilesLeft: 1.5 },
      { ...validState(), difficulty: 'extreme' },
      { ...validState(), randomState: -1 },
      { ...validState(), randomState: 4294967296 },
      { ...validState(), randomState: 1.5 },
      null,
    ];
    for (const value of invalidValues) {
      expect(() => parseGameState(value), JSON.stringify(value)).toThrow();
    }
  });
});

describe('summary', () => {
  it('summary_returns_score_difficulty_and_exactly_tiles_left_and_checks_detail_limits', () => {
    expect(summarizeGame(validState({ score: 1450, difficulty: 'hard', tilesLeft: 100 }))).toEqual({
      score: 1450,
      category: 'hard',
      details: { tilesLeft: 100 },
    });
    expect(parseSummaryDetails({ tilesLeft: 0 })).toEqual({ tilesLeft: 0 });
    expect(parseSummaryDetails({ tilesLeft: 37 })).toEqual({ tilesLeft: 37 });
    expect(parseSummaryDetails({ tilesLeft: 100 })).toEqual({ tilesLeft: 100 });

    const invalidDetails: readonly unknown[] = [
      {},
      { tilesLeft: 37, extra: true },
      { tilesLeft: -1 },
      { tilesLeft: 101 },
      { tilesLeft: 1.5 },
      { tilesLeft: '37' },
      null,
    ];
    for (const details of invalidDetails) {
      expect(() => parseSummaryDetails(details), JSON.stringify(details)).toThrow();
    }
  });
});
