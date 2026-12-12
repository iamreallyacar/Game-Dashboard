import { describe, expect, it } from 'vitest';
import { BrowserGameRegistry } from '../../../apps/web/src/games/browser-game-registry.js';
import { createBrowserGameRegistry } from '../../../apps/web/src/games/create-browser-game-registry.js';

describe('games/browser-game-registry', () => {
  it('games_browser-game-registry_lists_in_order_finds_and_returns_null_for_unknown', () => {
    const registry = new BrowserGameRegistry<{ id: string }>();
    registry.register({ id: 'first' });
    registry.register({ id: 'second' });
    expect(registry.listGames()).toEqual([{ id: 'first' }, { id: 'second' }]);
    expect(registry.findGame('second')).toEqual({ id: 'second' });
    expect(registry.findGame('missing')).toBeNull();
  });

  it('games_browser-game-registry_throws_on_duplicate_ids', () => {
    const registry = new BrowserGameRegistry<{ id: string }>();
    registry.register({ id: 'same' });
    expect(() => {
      registry.register({ id: 'same' });
    }).toThrow('already registered');
  });

  it('games_create-browser-game-registry_registers_both_games_with_names_and_descriptions', () => {
    const registry = createBrowserGameRegistry();
    const games = registry.listGames();
    expect(games.map((game) => game.id)).toEqual(['number-game', 'block-game', 'colour-game']);
    expect(games.map((game) => game.name)).toEqual([
      'Number Game',
      'Block Game',
      'Colour Game',
    ]);
    for (const game of games) {
      expect(game.description.length).toBeGreaterThan(0);
    }
  });
});
