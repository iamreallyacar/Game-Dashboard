import {
  createGame,
  DIFFICULTY_PRESETS,
  GAME_STATE_UPGRADES,
  SUMMARY_DETAILS_UPGRADES,
  BOARD_WIDTH,
  parseGameState,
  parseSummaryDetails,
  summarizeGame,
  type GameState,
} from '@local/number-game';
import { describe, expect, it } from 'vitest';
import { cellsFromRows } from '../../../packages/number-game/src/test-support.js';

function validState(overrides: Partial<GameState> = {}): GameState {
  return {
    cells: cellsFromRows(['11........']),
    score: 0,
    stage: 1,
    difficulty: 'normal',
    addNumbersLeft: 5,
    hintsLeft: 3,
    reshuffleLeft: 0,
    randomState: 12345,
    ...overrides,
  };
}

describe('new-game', () => {
  it('new-game_creates_stage_one_with_the_preset_uses_and_a_seeded_board', () => {
    const easy = createGame({ difficulty: 'easy', seed: 12345 });
    expect(easy).toMatchObject({
      score: 0,
      stage: 1,
      difficulty: 'easy',
      addNumbersLeft: DIFFICULTY_PRESETS.easy.addNumbersUsesPerStage,
      hintsLeft: DIFFICULTY_PRESETS.easy.hintsPerStage,
    });
    expect(easy.cells.length).toBe(BOARD_WIDTH * BOARD_WIDTH);
    expect(easy.cells.length % BOARD_WIDTH).toBe(0);
    expect(easy.cells.some((cell) => cell !== null)).toBe(true);
    expect(typeof easy.randomState).toBe('number');
    expect(createGame({ difficulty: 'easy', seed: 12345 })).toEqual(easy);
    expect(createGame({ difficulty: 'easy', seed: 54321 }).cells).not.toEqual(easy.cells);
  });
});

describe('parse-game-state', () => {
  it('parse-game-state_accepts_a_valid_saved_state', () => {
    expect(
      parseGameState(validState({ cells: cellsFromRows(['11........', '23........']) })),
    ).toEqual(validState({ cells: cellsFromRows(['11........', '23........']) }));
  });

  it('parse-game-state_rejects_every_invalid_stored_value', () => {
    const invalidValues: unknown[] = [
      { ...validState(), extra: true },
      { ...validState(), cells: ['1', null] },
      { ...validState(), cells: cellsFromRows(['11.......']) },
      { ...validState(), cells: cellsFromRows(['..........', '11........']) },
      { ...validState(), score: -1 },
      { ...validState(), stage: 0 },
      { ...validState(), difficulty: 'extreme' },
      { ...validState(), addNumbersLeft: 6 },
      { ...validState(), hintsLeft: 4 },
      { ...validState(), randomState: 4294967296 },
      null,
    ];
    for (const value of invalidValues) {
      expect(() => parseGameState(value), JSON.stringify(value)).toThrow();
    }
  });
});

describe('summary', () => {
  it('summary_returns_the_score_difficulty_and_details', () => {
    expect(summarizeGame(validState({ score: 840, stage: 6 }))).toEqual({
      score: 840,
      category: 'normal',
      details: { stage: 6, difficulty: 'normal' },
    });
    expect(parseSummaryDetails({ stage: 6, difficulty: 'normal' })).toEqual({
      stage: 6,
      difficulty: 'normal',
    });
    for (const details of [
      { stage: 0, difficulty: 'normal' },
      { stage: 2.5, difficulty: 'normal' },
      { stage: 6, difficulty: 'extreme' },
      { stage: 6, difficulty: 'normal', extra: true },
    ]) {
      expect(() => parseSummaryDetails(details), JSON.stringify(details)).toThrow();
    }
  });
});

describe('stored-format-upgrades', () => {
  it('stored-format-upgrades_upgrades_a_version_one_state_and_details_only_for_width_10', () => {
    const stateUpgrade = GAME_STATE_UPGRADES[0];
    const detailsUpgrade = SUMMARY_DETAILS_UPGRADES[0];
    if (stateUpgrade === undefined || detailsUpgrade === undefined) {
      throw new Error('The Number Game must keep the width upgrade');
    }
    expect(stateUpgrade({ width: 10, ...validState() })).toEqual(validState());
    expect(detailsUpgrade({ width: 10, stage: 6, difficulty: 'normal' })).toEqual({
      stage: 6,
      difficulty: 'normal',
    });
    expect(() => stateUpgrade({ width: 11, ...validState() })).toThrow();
    expect(() => detailsUpgrade({ width: 11, stage: 6, difficulty: 'normal' })).toThrow();
    expect(() => stateUpgrade(null)).toThrow();
  });
});
