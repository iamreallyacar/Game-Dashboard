import type { GameResult } from '@local/game-server-api';
import { describe, expect, it, vi } from 'vitest';
import type { BrowserGame } from '../../../apps/web/src/games/browser-game.js';
import { describeColourGameDetails } from '../../../apps/web/src/games/colour-game/describe-colour-game-details.js';
import { colourGameBrowserModule } from '../../../apps/web/src/games/colour-game/colour-game-module.js';
import { createBrowserGameRegistry } from '../../../apps/web/src/games/create-browser-game-registry.js';
import { describeResultDetails } from '../../../apps/web/src/components/format-game-result.js';

describe('describe-colour-game-details', () => {
  it('describe-colour-game-details_returns_tiles_left_and_the_difficulty_label_and_rejects_an_unknown_category', () => {
    expect(describeColourGameDetails({ tilesLeft: 37 }, 'normal')).toEqual([
      { label: 'Tiles left', value: '37' },
      { label: 'Difficulty', value: 'Normal' },
    ]);
    expect(describeColourGameDetails({ tilesLeft: 0 }, 'hard')).toEqual([
      { label: 'Tiles left', value: 'board cleared' },
      { label: 'Difficulty', value: 'Hard' },
    ]);
    expect(() => describeColourGameDetails({ tilesLeft: 37 }, 'extreme')).toThrow();
  });
});

describe('colour-game-module', () => {
  it('colour-game-module_names_the_colour_game_with_three_categories_and_loads_both_screens', async () => {
    expect(colourGameBrowserModule.id).toBe('colour-game');
    expect(colourGameBrowserModule.name).toBe('Colour Game');
    expect(colourGameBrowserModule.description.length).toBeGreaterThan(0);
    expect(colourGameBrowserModule.categories).toEqual([
      { id: 'easy', label: 'Easy' },
      { id: 'normal', label: 'Normal' },
      { id: 'hard', label: 'Hard' },
    ]);
    expect(await colourGameBrowserModule.loadNewGameOptionsForm()).toBeTypeOf('function');
    expect(await colourGameBrowserModule.loadPlayScreen()).toBeTypeOf('function');
  });
});

describe('games/create-browser-game-registry', () => {
  it('games_create-browser-game-registry_registers_number_block_and_colour_games_with_detail_formatters', () => {
    const registry = createBrowserGameRegistry();
    expect(registry.listGames().map((game) => game.id)).toEqual([
      'number-game',
      'block-game',
      'colour-game',
    ]);
    const colour = registry.findGame('colour-game');
    expect(colour).toMatchObject({ name: 'Colour Game' });
    expect(colour?.description.length).toBeGreaterThan(0);
    expect(colour?.categories.map((category) => category.label)).toEqual([
      'Easy',
      'Normal',
      'Hard',
    ]);
    expect(colour?.describeDetails({ tilesLeft: 37 }, 'normal')).toEqual([
      { label: 'Tiles left', value: '37' },
      { label: 'Difficulty', value: 'Normal' },
    ]);
  });
});

describe('components/format-game-result', () => {
  it('components_format-game-result_passes_each_result_category_to_the_game_detail_formatter', () => {
    const describeDetails = vi.fn((_details: unknown, category?: string) => [
      { label: 'Category', value: category ?? 'missing' },
    ]);
    const game = {
      ...colourGameBrowserModule,
      describeDetails,
    } as BrowserGame;
    const result: GameResult = {
      playerId: 'Sam',
      score: 2860,
      category: 'hard',
      details: { tilesLeft: 4 },
      finishedAt: '2026-12-12T12:00:00.000Z',
    };
    expect(describeResultDetails(game, result)).toBe('Category hard');
    expect(describeDetails).toHaveBeenCalledWith({ tilesLeft: 4 }, 'hard');
  });
});
