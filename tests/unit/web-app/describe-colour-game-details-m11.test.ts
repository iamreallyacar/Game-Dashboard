import { describe, expect, it } from 'vitest';
import { describeColourGameDetails } from '../../../apps/web/src/games/colour-game/describe-colour-game-details.js';

describe('describe-colour-game-details M11', () => {
  it('describe-colour-game-details_shows_board_cleared_for_zero_tiles_and_the_number_otherwise', () => {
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
  });

  it('describe-colour-game-details_rejects_a_category_that_is_not_a_colour_game_difficulty', () => {
    expect(() => describeColourGameDetails({ tilesLeft: 0 }, 'standard')).toThrow(/standard/);
    expect(() => describeColourGameDetails({ tilesLeft: 0 }, undefined)).toThrow();
  });
});
