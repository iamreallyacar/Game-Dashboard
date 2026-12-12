// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import PointsPopUp from '../../apps/web/src/components/PointsPopUp.svelte';

// eslint-disable-next-line @typescript-eslint/unbound-method
const originalMatchMedia = window.matchMedia;

function installReducedMotion(): void {
  window.matchMedia = vi.fn(() => ({
    matches: true,
    media: '(prefers-reduced-motion: reduce)',
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => true,
  }));
}

afterEach(() => {
  cleanup();
  window.matchMedia = originalMatchMedia;
});

describe('components/PointsPopUp.svelte M11', () => {
  it('PointsPopUp_shows_the_clear_bonus_beside_the_points_only_when_it_is_above_zero', () => {
    render(PointsPopUp, {
      props: {
        pointsEarned: 10,
        cheerWords: '發',
        clearBonus: 600,
        textCellShare: 0.5,
        riseCells: 1.5,
      },
    });
    expect(screen.getByText('+10', { exact: true })).toBeTruthy();
    expect(screen.getByText('發', { exact: true })).toBeTruthy();
    expect(screen.getByText(/Clear bonus \+600/)).toBeTruthy();
  });

  it('PointsPopUp_shows_no_clear_bonus_text_for_a_zero_or_missing_bonus', () => {
    render(PointsPopUp, {
      props: {
        pointsEarned: 60,
        cheerWords: null,
        clearBonus: 0,
        textCellShare: 0.5,
        riseCells: 1.5,
      },
    });
    expect(screen.queryByText(/Clear bonus/)).toBeNull();
    cleanup();

    render(PointsPopUp, {
      props: { pointsEarned: 60, cheerWords: null, textCellShare: 0.5, riseCells: 1.5 },
    });
    expect(screen.queryByText(/Clear bonus/)).toBeNull();
  });

  it('PointsPopUp_keeps_the_points_clear_bonus_and_cheer_words_visible_under_reduced_motion', () => {
    installReducedMotion();
    render(PointsPopUp, {
      props: {
        pointsEarned: 10,
        cheerWords: '發',
        clearBonus: 600,
        textCellShare: 0.5,
        riseCells: 1.5,
      },
    });
    const points = screen.getByText('+10', { exact: true });
    const words = screen.getByText('發', { exact: true });
    const bonus = screen.getByText(/Clear bonus \+600/);
    for (const element of [points, words, bonus]) {
      expect(element).toBeTruthy();
      expect(element.getAttribute('aria-hidden')).toBeNull();
    }
    expect(points.parentElement?.getAttribute('aria-hidden')).toBe('true');
    expect(points.parentElement?.getAttribute('style')).toContain('--cheer-duration: 2000ms');
  });
});
