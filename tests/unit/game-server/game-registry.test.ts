import { HttpError } from '../../../apps/server/src/http-error.js';
import { counterTestGame } from '../../../apps/server/src/counter-test-game.js';
import { GameRegistry } from '../../../apps/server/src/games/game-registry.js';
import { createGameRegistry } from '../../../apps/server/src/games/create-game-registry.js';
import { describe, expect, it } from 'vitest';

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
});
