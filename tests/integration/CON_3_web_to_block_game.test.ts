import { describe, expect, it } from 'vitest';
import { blockGameBrowserModule } from '../../apps/web/src/games/block-game/block-game-module.js';

describe('CON-3 Web App to Block Game Rules', () => {
  it('CON_3_web_uses_the_block_rules_for_labels_details_and_the_lazy_screen', async () => {
    expect(blockGameBrowserModule.categories).toEqual([{ id: 'standard', label: 'All games' }]);
    expect(blockGameBrowserModule.describeDetails({ linesCleared: 17 })).toEqual([
      { label: 'Lines cleared', value: '17' },
    ]);
    expect(await blockGameBrowserModule.loadPlayScreen()).toBeTypeOf('function');
  });
});
