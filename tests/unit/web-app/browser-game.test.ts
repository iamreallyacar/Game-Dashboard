import type { GameResult } from '@local/game-server-api';
import { describe, expect, it, vi } from 'vitest';
import { describeResultDetails } from '../../../apps/web/src/components/format-game-result.js';
import { describeBlockGameDetails } from '../../../apps/web/src/games/block-game/block-game-module.js';
import { BrowserGameRegistry, type BrowserGame } from '../../../apps/web/src/games/browser-game.js';
import { createBrowserGameRegistry } from '../../../apps/web/src/games/create-browser-game-registry.js';
import {
  colourGameBrowserModule,
  describeColourGameDetails,
} from '../../../apps/web/src/games/colour-game/colour-game-module.js';
import { describeNumberGameDetails } from '../../../apps/web/src/games/number-game/number-game-module.js';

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
    expect(games.map((game) => game.name)).toEqual(['Number Game', 'Block Game', 'Colour Game']);
    for (const game of games) {
      expect(game.description.length).toBeGreaterThan(0);
    }
  });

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

describe('describe-game-details', () => {
  it('labels block game lines cleared and rejects malformed details', () => {
    expect(describeBlockGameDetails({ linesCleared: 14 })).toEqual([
      { label: 'Lines cleared', value: '14' },
    ]);
    expect(() => describeBlockGameDetails({ size: 10, linesCleared: 0 })).toThrow(
      "unknown field 'size'",
    );
    expect(() => describeBlockGameDetails({ linesCleared: '3' })).toThrow(
      'linesCleared must be a whole number',
    );
  });

  it('labels number game stage and difficulty and rejects malformed details', () => {
    expect(describeNumberGameDetails({ stage: 3, difficulty: 'hard' })).toEqual([
      { label: 'Stage', value: '3' },
      { label: 'Difficulty', value: 'Hard' },
    ]);
    expect(() => describeNumberGameDetails({ stage: '3', difficulty: 'hard' })).toThrow(
      'stage must be a whole number',
    );
    expect(() => describeNumberGameDetails({ stage: 3, difficulty: 'odd' })).toThrow(
      'difficulty must be one of',
    );
  });

  it('labels colour game tiles left or board cleared and rejects invalid categories', () => {
    expect(describeColourGameDetails({ tilesLeft: 0 }, 'normal')).toEqual([
      { label: 'Tiles left', value: 'board cleared' },
      { label: 'Difficulty', value: 'Normal' },
    ]);
    expect(describeColourGameDetails({ tilesLeft: 4 }, 'normal')).toEqual([
      { label: 'Tiles left', value: '4' },
      { label: 'Difficulty', value: 'Normal' },
    ]);
    expect(describeColourGameDetails({ tilesLeft: 37 }, 'easy')).toEqual([
      { label: 'Tiles left', value: '37' },
      { label: 'Difficulty', value: 'Easy' },
    ]);
    expect(() => describeColourGameDetails({ tilesLeft: 0 }, 'standard')).toThrow(/standard/);
    expect(() => describeColourGameDetails({ tilesLeft: 0 }, undefined)).toThrow();
  });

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
