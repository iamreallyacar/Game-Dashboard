// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import NumberGameMatchEffect from '../../apps/web/src/games/number-game/NumberGameMatchEffect.svelte';
import type { MatchEffect } from '../../apps/web/src/games/number-game/match-effect.js';

const EFFECT: MatchEffect = {
  id: 1,
  firstCell: { row: 0, column: 1 },
  secondCell: { row: 2, column: 4 },
  pointsEarned: 10,
  cheerWords: '發',
};

afterEach(cleanup);

describe('games/number-game/NumberGameMatchEffect.svelte', () => {
  it('NumberGameMatchEffect_shows_the_points_and_cheer_words_with_bursts_under_normal_motion', () => {
    const { container } = render(NumberGameMatchEffect, {
      props: { effect: EFFECT, reducedMotion: false },
    });
    expect(container.querySelectorAll('.over-cell.burst')).toHaveLength(2);
    expect(container.querySelectorAll('.static-highlight')).toHaveLength(0);
    expect(screen.getByText('+10', { exact: true })).toBeTruthy();
    expect(screen.getByText('發', { exact: true })).toBeTruthy();
    expect(screen.getByText('發', { exact: true }).classList.contains('cheer-words')).toBe(true);
  });

  it('NumberGameMatchEffect_shows_a_static_highlight_on_both_cleared_cells_under_reduced_motion', () => {
    const { container } = render(NumberGameMatchEffect, {
      props: { effect: EFFECT, reducedMotion: true },
    });
    expect(container.querySelectorAll('.over-cell.burst')).toHaveLength(0);
    expect(container.querySelectorAll('.static-highlight')).toHaveLength(2);
    expect(screen.getByText('+10', { exact: true })).toBeTruthy();
    expect(screen.getByText('發', { exact: true })).toBeTruthy();
  });
});
