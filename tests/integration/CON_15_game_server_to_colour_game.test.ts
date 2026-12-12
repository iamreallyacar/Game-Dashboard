import { describe, expect, it } from 'vitest';
import { createGame, summarizeGame, type GameState } from '@local/colour-game';
import { colourGameServerModule } from '../../apps/server/src/games/colour-game.js';

describe('CON-15 Game Server to Colour Game Rules', () => {
  it('CON_15_creates_the_same_state_and_summary_as_the_colour_game_rules', () => {
    const started = colourGameServerModule.startGame({ difficulty: 'hard' }, 777);
    expect(started.state).toEqual(createGame({ difficulty: 'hard', seed: 777 }));
    expect(started.storedState.stateVersion).toBe(1);
    expect(colourGameServerModule.summarize(started.storedState)).toEqual(
      summarizeGame(started.state as GameState),
    );
  });
});
