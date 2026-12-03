import { describe, expect, it } from 'vitest';
import { numberGameBrowserModule } from '../../apps/web/src/games/number-game/number-game-module.js';

describe('CON-2 Web App to Number Game Rules', () => {
  it('CON_2_web_uses_the_number_rules_for_labels_details_and_the_lazy_screen', async () => {
    expect(numberGameBrowserModule.categories.map((category) => category.label)).toEqual([
      'Easy',
      'Normal',
      'Hard',
    ]);
    expect(numberGameBrowserModule.describeDetails({ stage: 6, difficulty: 'normal' })).toEqual([
      { label: 'Stage', value: '6' },
      { label: 'Difficulty', value: 'Normal' },
    ]);
    expect(await numberGameBrowserModule.loadPlayScreen()).toBeTypeOf('function');
  });
});
