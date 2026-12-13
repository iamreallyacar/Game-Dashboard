import { applyPlacement, parseGameState } from '@local/block-game';
import { describe, expect, it } from 'vitest';
import { blockGameBrowserModule } from '../../apps/web/src/games/block-game/block-game-module.js';
import { buildPlacementPreview } from '../../apps/web/src/games/block-game/placement-preview.js';
import { cellsFromRows, makeTestState } from '../../packages/block-game/src/test-support.js';

describe('CON-3 Web App to Block Game Rules', () => {
  it('CON_3_web_uses_the_block_rules_for_labels_details_and_the_lazy_screen', async () => {
    expect(blockGameBrowserModule.categories).toEqual([{ id: 'standard', label: 'All games' }]);
    expect(blockGameBrowserModule.describeDetails({ linesCleared: 17 })).toEqual([
      { label: 'Lines cleared', value: '17' },
    ]);
    expect(await blockGameBrowserModule.loadPlayScreen()).toBeTypeOf('function');
  });

  it('CON_3_web_uses_the_block_rules_for_a_landing_preview_a_placement_and_line_scoring', () => {
    const stored = makeTestState({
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
    const state = parseGameState(JSON.parse(JSON.stringify(stored)));
    const preview = buildPlacementPreview(state, 'single', { topRow: 0, leftColumn: 0 });
    expect(preview).toEqual({
      coveredCellIndexes: [0],
      fits: true,
      clearingCellIndexes: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    });

    const result = applyPlacement(state, 0, 0, 0);
    expect(result.accepted).toBe(true);
    if (!result.accepted) {
      return;
    }
    expect(result.clearedRows).toEqual([0]);
    expect(result.pointsEarned).toBe(11);
    expect(result.state.score).toBe(11);
    expect(result.state.linesCleared).toBe(1);
  });
});
