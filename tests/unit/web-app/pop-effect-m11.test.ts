import { describe, expect, it } from 'vitest';
import type { PopEffect } from '../../../apps/web/src/games/colour-game/pop-effect.js';

describe('pop-effect M11', () => {
  it('pop-effect_carries_the_clear_bonus_and_the_chinese_cheer_words', () => {
    const effect: PopEffect = {
      id: 7,
      poppedCells: [
        { row: 2, column: 1 },
        { row: 2, column: 2 },
      ],
      pointsAt: { row: 1, column: 1 },
      pointsEarned: 10,
      clearBonus: 600,
      cheerWords: '發',
    };
    expect(effect.clearBonus).toBe(600);
    expect(effect.cheerWords).toBe('發');
  });

  it('pop-effect_carries_null_words_when_no_cheer_plays', () => {
    const effect: PopEffect = {
      id: 8,
      poppedCells: [{ row: 5, column: 5 }],
      pointsAt: { row: 4, column: 5 },
      pointsEarned: 100,
      clearBonus: 0,
      cheerWords: null,
    };
    expect(effect.clearBonus).toBe(0);
    expect(effect.cheerWords).toBeNull();
  });
});
