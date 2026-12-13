import { describe, expect, it } from 'vitest';
import { colourGameServerModule } from '../../../apps/server/src/games/colour-game.js';
import { createGameRegistry } from '../../../apps/server/src/games/create-game-registry.js';
import { HttpError } from '../../../apps/server/src/http-error.js';
import { colourStateFromRows } from '../../helpers/game-fixtures.js';

const SELECTION_ROWS: readonly string[] = [
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'BRRYRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
];

function stored(rows: readonly string[], score = 0) {
  return {
    stateJson: JSON.stringify(colourStateFromRows(rows, { score })),
    stateVersion: 1,
  };
}

function expectHttpError(work: () => unknown, statusCode: number, errorCode: string): void {
  try {
    work();
  } catch (error) {
    expect(error).toBeInstanceOf(HttpError);
    expect(error).toMatchObject({ statusCode, errorCode });
    return;
  }
  throw new Error(`Expected a ${String(statusCode)} ${errorCode} error`);
}

describe('games/colour-game', () => {
  it('games_colour-game_declares_colour-game_categories_and_requires_a_known_difficulty', () => {
    expect(colourGameServerModule.id).toBe('colour-game');
    expect(colourGameServerModule.categories).toEqual(['easy', 'normal', 'hard']);
    expectHttpError(
      () => colourGameServerModule.startGame({ difficulty: 'extreme' }, 1),
      400,
      'invalid-options',
    );
    expect(colourGameServerModule.startGame({ difficulty: 'hard' }, 1).state).toMatchObject({
      score: 0,
      tilesLeft: 100,
      difficulty: 'hard',
    });
  });

  it('games_colour-game_creates_a_100_tile_board_with_score_zero_and_summarizes_with_tiles_left', () => {
    const started = colourGameServerModule.startGame({ difficulty: 'normal' }, 12345);
    const state = started.state as {
      readonly cells: readonly string[];
      readonly score: number;
      readonly tilesLeft: number;
      readonly difficulty: string;
    };
    expect(state.cells).toHaveLength(100);
    expect(state.cells.every((cell) => ['red', 'blue', 'green', 'yellow'].includes(cell))).toBe(
      true,
    );
    expect(state).toMatchObject({ score: 0, tilesLeft: 100, difficulty: 'normal' });
    expect(colourGameServerModule.summarize(started.storedState)).toEqual({
      score: 0,
      category: 'normal',
      details: { tilesLeft: 100 },
    });
  });

  it('games_colour-game_refuses_every_move_as_invalid-move_and_reports_a_broken_state_as_broken-save', () => {
    const started = colourGameServerModule.startGame({ difficulty: 'easy' }, 1);
    for (const move of [{ type: 'reshuffle' }, {}]) {
      expectHttpError(
        () => colourGameServerModule.applyMove(started.storedState, move),
        400,
        'invalid-move',
      );
    }
    expectHttpError(
      () =>
        colourGameServerModule.summarize({
          stateJson: JSON.stringify({ unknownField: true }),
          stateVersion: 1,
        }),
      500,
      'broken-save',
    );
  });

  it('games_create-game-registry_registers_number_game_block_game_and_colour_game', () => {
    const registry = createGameRegistry();
    expect(registry.getSavedGame('number-game').id).toBe('number-game');
    expect(registry.getSavedGame('block-game').id).toBe('block-game');
    expect(registry.getSavedGame('colour-game').id).toBe('colour-game');
  });
});

describe('games/colour-game pop move', () => {
  it('games_colour-game_declares_a_whole_number_pop_and_applies_it_through_the_rules', () => {
    const outcome = colourGameServerModule.applyMove(stored(SELECTION_ROWS), {
      type: 'pop',
      index: 21,
    });
    if (!outcome.accepted) {
      throw new Error(`Expected an accepted pop, got ${outcome.reason}`);
    }
    expect(outcome.gameOver).toBe(false);
    expect(outcome.summary).toEqual({
      score: 10,
      category: 'normal',
      details: { tilesLeft: 98 },
    });
    const saved = JSON.parse(outcome.storedState.stateJson) as {
      readonly cells: readonly unknown[];
    };
    expect(saved.cells).toHaveLength(100);
    expect(saved.cells.filter((cell) => cell === null)).toHaveLength(2);
  });

  it('games_colour-game_refuses_an_empty_cell_an_isolated_tile_and_an_out_of_range_index', () => {
    const emptyRows = SELECTION_ROWS.map((row, index) => (index === 0 ? `.BGYRBGYRB` : row));
    expect(colourGameServerModule.applyMove(stored(emptyRows), { type: 'pop', index: 0 })).toEqual({
      accepted: false,
      reason: 'empty-cell',
    });
    expect(
      colourGameServerModule.applyMove(stored(SELECTION_ROWS), { type: 'pop', index: 3 }),
    ).toEqual({ accepted: false, reason: 'isolated-tile' });
    expect(
      colourGameServerModule.applyMove(stored(SELECTION_ROWS), { type: 'pop', index: 100 }),
    ).toEqual({ accepted: false, reason: 'cell-out-of-range' });
  });

  it('games_colour-game_refuses_a_move_with_an_unknown_field_or_a_non_whole_index_as_invalid_move', () => {
    expectHttpError(
      () =>
        colourGameServerModule.applyMove(stored(SELECTION_ROWS), {
          type: 'pop',
          index: 21,
          extra: true,
        }),
      400,
      'invalid-move',
    );
    expectHttpError(
      () =>
        colourGameServerModule.applyMove(stored(SELECTION_ROWS), {
          type: 'pop',
          index: 1.5,
        }),
      400,
      'invalid-move',
    );
  });

  it('games_colour-game_reports_a_broken_stored_state_as_broken-save', () => {
    expectHttpError(
      () =>
        colourGameServerModule.summarize({
          stateJson: JSON.stringify({ unknownField: true }),
          stateVersion: 1,
        }),
      500,
      'broken-save',
    );
  });
});
