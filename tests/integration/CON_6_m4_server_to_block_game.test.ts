import { describe, expect, it } from 'vitest';
import { createGameRegistry } from '../../apps/server/src/games/create-game-registry.js';
import { parseGameState } from '@local/block-game';
import { cellsFromRows, makeTestState } from '../../packages/block-game/src/test-support.js';

describe('CON-6 Game Server to Block Game Rules M4', () => {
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
