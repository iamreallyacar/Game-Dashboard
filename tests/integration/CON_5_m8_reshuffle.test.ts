import type { GameState } from '@local/number-game';
import { createGameRegistry } from '../../apps/server/src/games/create-game-registry.js';
import { describe, expect, it } from 'vitest';

describe('CON-5 Game Server to Number Game Rules for Reshuffle', () => {
  it('CON_5_server_applies_a_reshuffle_and_stores_the_spent_use_through_the_real_rules', () => {
    const game = createGameRegistry().getSavedGame('number-game');
    const started = game.startGame({ difficulty: 'normal' }, 12345);
    const outcome = game.applyMove(started.storedState, { type: 'reshuffle' });
    expect(outcome).toMatchObject({ accepted: true, gameOver: false });
    if (!outcome.accepted) {
      return;
    }
    const arranged = game.readState(outcome.storedState) as GameState;
    expect(arranged.reshuffleLeft).toBe(0);
    expect(arranged.stage).toBe(1);
    expect(arranged.score).toBe(0);
    const startedState = game.readState(started.storedState) as GameState;
    expect(arranged.cells.filter((cell) => cell !== null)).toHaveLength(
      startedState.cells.filter((cell) => cell !== null).length,
    );

    expect(game.applyMove(outcome.storedState, { type: 'reshuffle' })).toEqual({
      accepted: false,
      reason: 'no-uses-left',
    });
  });
});
