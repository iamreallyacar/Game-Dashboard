import { createGameRegistry } from '../../apps/server/src/games/create-game-registry.js';
import { parseGameState, summarizeGame } from '@local/block-game';
import { describe, expect, it } from 'vitest';

describe('CON-6 Game Server to Block Game Rules', () => {
  it('CON_6_server_starts_and_places_a_block_game_with_its_own_rules', () => {
    const game = createGameRegistry().getSavedGame('block-game');
    const started = game.startGame({}, 12345);
    const state = parseGameState(JSON.parse(started.storedState.stateJson));
    const firstShapeSlot = state.slots.findIndex((shapeId) => shapeId !== null);
    expect(firstShapeSlot).toBe(0);
    const outcome = game.applyMove(started.storedState, {
      type: 'place-shape',
      slotIndex: firstShapeSlot,
      topRow: 0,
      leftColumn: 0,
    });
    expect(outcome.accepted).toBe(true);
    if (!outcome.accepted) {
      return;
    }
    const movedState = parseGameState(JSON.parse(outcome.storedState.stateJson));
    expect(outcome.summary).toEqual(summarizeGame(movedState));
    expect(movedState.shapesPlaced).toBe(1);
  });
});
