import { describe, expect, it } from 'vitest';
import { createGameRegistry } from '../../../apps/server/src/games/create-game-registry.js';
import { colourGameServerModule } from '../../../apps/server/src/games/colour-game.js';
import { HttpError } from '../../../apps/server/src/http-error.js';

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
    for (const move of [{ type: 'pop', index: 27 }, { type: 'reshuffle' }, {}]) {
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
