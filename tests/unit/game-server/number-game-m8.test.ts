import type { GameState } from '@local/number-game';
import { describe, expect, it } from 'vitest';
import { numberGameServerModule } from '../../../apps/server/src/games/number-game.js';
import type { StoredGameState } from '../../../apps/server/src/games/game-registry.js';
import { cellsFromRows } from '../../../packages/number-game/src/test-support.js';

function state(overrides: Partial<GameState> = {}): GameState {
  return {
    cells: cellsFromRows(['3737......']),
    score: 40,
    stage: 2,
    difficulty: 'normal',
    addNumbersLeft: 3,
    hintsLeft: 2,
    reshuffleLeft: 1,
    randomState: 12345,
    ...overrides,
  };
}

function store(gameState: GameState): StoredGameState {
  return { stateJson: JSON.stringify(gameState), stateVersion: 2 };
}

describe('Number Game server module Reshuffle', () => {
  it('games_number-game_declares_reshuffle_with_the_other_moves_and_stores_the_spent_use', () => {
    const outcome = numberGameServerModule.applyMove(store(state()), { type: 'reshuffle' });
    expect(outcome).toMatchObject({ accepted: true, gameOver: false });
    if (!outcome.accepted) {
      return;
    }
    const arranged = numberGameServerModule.readState(outcome.storedState) as GameState;
    expect(arranged.reshuffleLeft).toBe(0);
    expect(arranged.score).toBe(40);
    expect(arranged.stage).toBe(2);
    const digits = arranged.cells.filter(
      (cell): cell is Exclude<GameState['cells'][number], null> => cell !== null,
    );
    expect([...digits].sort()).toEqual([3, 3, 7, 7]);
  });

  it('games_number-game_refuses_a_second_reshuffle_with_no_uses_left', () => {
    const first = numberGameServerModule.applyMove(store(state()), { type: 'reshuffle' });
    if (!first.accepted) {
      throw new Error('The first Reshuffle must be accepted');
    }
    expect(numberGameServerModule.applyMove(first.storedState, { type: 'reshuffle' })).toEqual({
      accepted: false,
      reason: 'no-uses-left',
    });
  });
});
