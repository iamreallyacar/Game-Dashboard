import { describe, expect, it } from 'vitest';
import { counterTestGame } from '../../../apps/server/src/counter-test-game.js';
import { blockGameServerModule } from '../../../apps/server/src/games/block-game.js';
import { createGameRegistry } from '../../../apps/server/src/games/create-game-registry.js';
import { GameRegistry } from '../../../apps/server/src/games/game-registry.js';
import { numberGameServerModule } from '../../../apps/server/src/games/number-game.js';
import { HttpError } from '../../../apps/server/src/http-error.js';
import { numberGameState } from '../../helpers/game-fixtures.js';

const NUMBER_STATE = numberGameState();

function numberStored(version = 3): { readonly stateJson: string; readonly stateVersion: number } {
  return { stateJson: JSON.stringify(NUMBER_STATE), stateVersion: version };
}

describe('games/game-registry', () => {
  it('games_game-registry_registers_and_retrieves_games_and_rejects_duplicates', () => {
    const registry = new GameRegistry();
    registry.register(counterTestGame);
    expect(registry.getSavedGame('counter')).toBe(counterTestGame);
    expect(() => {
      registry.register(counterTestGame);
    }).toThrow('already registered');
  });

  it('games_game-registry_throws_404_unknown_game_for_an_unknown_id', () => {
    expect(() => new GameRegistry().getSavedGame('chess')).toThrow(HttpError);
    try {
      new GameRegistry().getSavedGame('chess');
    } catch (error) {
      expect(error).toMatchObject({ statusCode: 404, errorCode: 'unknown-game' });
    }
  });

  it('games_create-game-registry_registers_number_and_block_games_together', () => {
    const registry = createGameRegistry();
    expect(registry.getSavedGame('number-game').id).toBe('number-game');
    expect(registry.getSavedGame('block-game').id).toBe('block-game');
    expect(() => registry.getSavedGame('survivor-game')).toThrow(
      expect.objectContaining({ errorCode: 'unknown-game' }) as Error,
    );
  });

  it('games_game-registry_validates_options_and_moves_and_summarizes_a_state', () => {
    const registry = createGameRegistry();
    const game = registry.getSavedGame('number-game');

    expect(() => game.startGame({ difficulty: 'extreme' }, 1)).toThrow(HttpError);
    expect(game.startGame({ difficulty: 'easy' }, 1).storedState.stateVersion).toBe(3);
    expect(() => game.applyMove(numberStored(), { type: 'match' })).toThrow(HttpError);
    expect(
      game.applyMove(numberStored(), { type: 'match', firstIndex: 0, secondIndex: 1 }),
    ).toMatchObject({
      accepted: true,
      gameOver: false,
    });
    const refused = game.applyMove(numberStored(), {
      type: 'match',
      firstIndex: 0,
      secondIndex: 2,
    });
    expect(refused).toEqual({ accepted: false, reason: 'empty-cell' });
    expect(game.summarize(numberStored())).toEqual({
      score: 0,
      category: 'normal',
      details: { stage: 1, difficulty: 'normal' },
    });
  });

  it('games_game-registry_upgrades_and_checks_a_stored_state', () => {
    const game = createGameRegistry().getSavedGame('number-game');
    const versionOneState = { ...NUMBER_STATE, width: 10 };
    const stored = { stateJson: JSON.stringify(versionOneState), stateVersion: 1 };
    expect(game.readState(stored)).toEqual(expect.objectContaining({ cells: NUMBER_STATE.cells }));
    expect(() => game.readState(numberStored(99))).toThrow(HttpError);
  });

  it('games_number-game_and_block-game_declare_categories_options_and_moves', () => {
    const registry = createGameRegistry();
    expect(numberGameServerModule.categories).toEqual(['easy', 'normal', 'hard']);
    expect(blockGameServerModule.categories).toEqual(['standard']);

    const number = registry.getSavedGame('number-game');
    expect(() => number.startGame({ difficulty: 'extreme' }, 1)).toThrow(HttpError);
    expect(number.startGame({ difficulty: 'hard' }, 1).state).toMatchObject({
      difficulty: 'hard',
    });
    expect(
      number.applyMove(numberStored(), { type: 'match', firstIndex: 0, secondIndex: 1 }),
    ).toMatchObject({ accepted: true });
    expect(number.applyMove(numberStored(), { type: 'hint' })).toMatchObject({ accepted: true });
    expect(number.applyMove(numberStored(), { type: 'add-numbers' })).toMatchObject({
      accepted: true,
    });

    const block = registry.getSavedGame('block-game');
    expect(block.startGame({}, 1).state).toMatchObject({ score: 0, shapesPlaced: 0 });
    expect(() => block.startGame({ difficulty: 'easy' }, 1)).toThrow(HttpError);
    expect(
      block.applyMove(block.startGame({}, 1).storedState, {
        type: 'place-shape',
        slotIndex: 0,
        topRow: 0,
        leftColumn: 0,
      }),
    ).toMatchObject({ accepted: true });
  });
});
