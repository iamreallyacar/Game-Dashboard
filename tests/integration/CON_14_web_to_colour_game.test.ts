import { describe, expect, it } from 'vitest';
import { createGame, DIFFICULTY_IDS, summarizeGame } from '@local/colour-game';
import { colourGameBrowserModule } from '../../apps/web/src/games/colour-game/colour-game-module.js';

describe('CON-14 Web App to Colour Game Rules', () => {
  it('CON_14_reads_a_new_colour_game_state_and_formats_its_summary_details', () => {
    const state = createGame({ difficulty: 'normal', seed: 4242 });
    const summary = summarizeGame(state);
    expect(summary).toEqual({
      score: 0,
      category: 'normal',
      details: { tilesLeft: 100 },
    });
    expect(colourGameBrowserModule.describeDetails(summary.details, summary.category)).toEqual([
      { label: 'Tiles left', value: '100' },
      { label: 'Difficulty', value: 'Normal' },
    ]);
    expect(colourGameBrowserModule.categories.map((category) => category.id)).toEqual(
      DIFFICULTY_IDS,
    );
  });
});
