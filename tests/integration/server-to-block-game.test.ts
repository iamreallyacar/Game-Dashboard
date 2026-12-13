import { parseGameState, summarizeGame } from '@local/block-game';
import { describe, expect, it } from 'vitest';
import { createGameRegistry } from '../../apps/server/src/games/create-game-registry.js';
import { cellsFromRows, makeTestState } from '../../packages/block-game/src/test-support.js';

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

  it('CON_6_server_applies_a_line_clearing_block_placement_and_summarizes_its_lines', () => {
    const game = createGameRegistry().getSavedGame('block-game');
    const state = makeTestState({
      cells: cellsFromRows([
        '.000000000',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
      ]),
    });
    const outcome = game.applyMove(
      { stateJson: JSON.stringify(state), stateVersion: 1 },
      { type: 'place-shape', slotIndex: 0, topRow: 0, leftColumn: 0 },
    );
    expect(outcome.accepted).toBe(true);
    if (!outcome.accepted) {
      return;
    }
    const moved = parseGameState(JSON.parse(outcome.storedState.stateJson));
    expect(moved.linesCleared).toBe(1);
    expect(outcome.summary).toEqual({
      score: 11,
      category: 'standard',
      details: { linesCleared: 1 },
    });
  });
});
