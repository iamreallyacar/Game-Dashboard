import { describe, expect, it } from 'vitest';
import { createBrowserGameRegistry } from '../../../apps/web/src/games/create-browser-game-registry.js';

describe('games/create-browser-game-registry M2', () => {
  it('games_create-browser-game-registry_registers_both_games_with_categories_and_formatters', () => {
    const registry = createBrowserGameRegistry();
    expect(registry.listGames().map((game) => game.id)).toEqual([
      'number-game',
      'block-game',
      'colour-game',
    ]);
    const number = registry.findGame('number-game');
    const block = registry.findGame('block-game');
    expect(number).toMatchObject({ name: 'Number Game' });
    expect(number?.description.length).toBeGreaterThan(0);
    expect(number?.categories.map((category) => category.label)).toEqual([
      'Easy',
      'Normal',
      'Hard',
    ]);
    expect(number?.describeDetails({ stage: 6, difficulty: 'normal' })).toEqual([
      { label: 'Stage', value: '6' },
      { label: 'Difficulty', value: 'Normal' },
    ]);
    expect(block).toMatchObject({ name: 'Block Game' });
    expect(block?.description.length).toBeGreaterThan(0);
    expect(block?.categories).toEqual([{ id: 'standard', label: 'All games' }]);
    expect(block?.describeDetails({ linesCleared: 17 })).toEqual([
      { label: 'Lines cleared', value: '17' },
    ]);
  });
});
