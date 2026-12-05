import { applyMove } from '../../packages/number-game/src/move.js';
import { createGameRegistry } from '../../apps/server/src/games/create-game-registry.js';
import { parseGameState } from '@local/number-game';
import { summarizeGame } from '@local/number-game';
import { findValidPair } from '../../packages/number-game/src/find-pair.js';
import { describe, expect, it } from 'vitest';

describe('CON-5 Game Server to Number Game Rules', () => {
  it('CON_5_server_starts_and_moves_a_number_game_with_its_own_rules', () => {
    const game = createGameRegistry().getSavedGame('number-game');
    const started = game.startGame({ difficulty: 'normal' }, 12345);
    const state = parseGameState(JSON.parse(started.storedState.stateJson));
    const pair = findValidPair(state.cells, 10);
    if (pair === null) {
      throw new Error('A started game must have a pair');
    }
    const outcome = game.applyMove(started.storedState, {
      type: 'match',
      firstIndex: pair.firstIndex,
      secondIndex: pair.secondIndex,
    });
    expect(outcome.accepted).toBe(true);
    if (!outcome.accepted) {
      return;
    }
    const movedState = parseGameState(JSON.parse(outcome.storedState.stateJson));
    expect(outcome.summary).toEqual(summarizeGame(movedState));
    expect(applyMove(state, { type: 'hint' }).accepted).toBe(true);
  });

  it('CON_5_server_applies_hint_and_add_numbers_moves_through_the_same_rules', () => {
    const game = createGameRegistry().getSavedGame('number-game');
    const started = game.startGame({ difficulty: 'normal' }, 12345);
    const hint = game.applyMove(started.storedState, { type: 'hint' });
    expect(hint.accepted).toBe(true);
    if (!hint.accepted) {
      return;
    }
    const hintedState = parseGameState(JSON.parse(hint.storedState.stateJson));
    expect(hintedState.hintsLeft).toBe(2);

    const added = game.applyMove(hint.storedState, { type: 'add-numbers' });
    expect(added.accepted).toBe(true);
    if (!added.accepted) {
      return;
    }
    const addedState = parseGameState(JSON.parse(added.storedState.stateJson));
    expect(addedState.addNumbersLeft).toBe(4);
    expect(added.summary).toEqual(summarizeGame(addedState));
  });
});
