// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import BlockGameClearEffect from '../../apps/web/src/games/block-game/BlockGameClearEffect.svelte';
import type { ClearEffect } from '../../apps/web/src/games/block-game/clear-effect.js';

const EFFECT: ClearEffect = {
  id: 1,
  clearedCells: [
    { row: 0, column: 0 },
    { row: 0, column: 1 },
    { row: 1, column: 0 },
  ],
  pointsAt: { row: 0, column: 0 },
  pointsEarned: 30,
  cheerWords: '發',
};

afterEach(cleanup);

describe('games/block-game/BlockGameClearEffect.svelte', () => {
  it('BlockGameClearEffect_shows_the_flash_under_normal_motion_while_keeping_the_points_and_cheer_words', () => {
    const { container } = render(BlockGameClearEffect, {
      props: { effect: EFFECT, reducedMotion: false },
    });
    expect(container.querySelectorAll('.flash')).toHaveLength(3);
    expect(container.querySelectorAll('.static-highlight')).toHaveLength(0);
    expect(screen.getByText('+30', { exact: true })).toBeTruthy();
    expect(screen.getByText('發', { exact: true })).toBeTruthy();
  });

  it('BlockGameClearEffect_shows_a_static_highlight_on_every_cleared_cell_under_reduced_motion', () => {
    const { container } = render(BlockGameClearEffect, {
      props: { effect: EFFECT, reducedMotion: true },
    });
    expect(container.querySelectorAll('.static-highlight')).toHaveLength(3);
    expect(container.querySelectorAll('.flash')).toHaveLength(0);
    expect(screen.getByText('+30', { exact: true })).toBeTruthy();
    expect(screen.getByText('發', { exact: true })).toBeTruthy();
  });
});
