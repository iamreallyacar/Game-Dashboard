import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import PointsPopUp from '../../apps/web/src/components/PointsPopUp.svelte';

function installReducedMotion(): void {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      matches: true,
      media: '(prefers-reduced-motion: reduce)',
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => true,
    })),
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('components/PointsPopUp.svelte', () => {
  it('PointsPopUp_shows_the_points_and_cheer_words_and_hides_both_from_assistive_technology', () => {
    render(PointsPopUp, {
      props: { pointsEarned: 10, cheerWords: '發', textCellShare: 0.5, riseCells: 1.5 },
    });
    expect(screen.getByText('+10', { exact: true })).toBeTruthy();
    expect(screen.getByText('發', { exact: true })).toBeTruthy();
    const popUp = screen.getByText('+10', { exact: true }).parentElement;
    expect(popUp?.getAttribute('aria-hidden')).toBe('true');
    expect(popUp?.getAttribute('style')).toContain('--cheer-duration: 2000ms');
    expect(screen.getByText('發', { exact: true }).classList.contains('cheer-words')).toBe(true);
  });

  it('PointsPopUp_shows_only_the_points_when_no_cheer_words_play', () => {
    render(PointsPopUp, {
      props: { pointsEarned: 60, cheerWords: null, textCellShare: 0.5, riseCells: 1.5 },
    });
    expect(screen.getByText('+60', { exact: true })).toBeTruthy();
    expect(screen.queryByText('發', { exact: true })).toBeNull();
  });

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

  it('PointsPopUp_renders_floating_curse_words_with_or_without_points_and_keeps_them_visible_under_reduced_motion', () => {
    render(PointsPopUp, {
      props: { curseWords: '番薯', textCellShare: 0.5, riseCells: 1.5 },
    });
    const soloCurse = screen.getByText('番薯', { exact: true });
    expect(soloCurse.classList.contains('curse-words')).toBe(true);
    expect(soloCurse.getAttribute('lang')).toBe('zh');
    expect(document.querySelector('.points')).toBeNull();
    expect(document.querySelector('.cheer-words')).toBeNull();
    expect(soloCurse.parentElement?.getAttribute('aria-hidden')).toBe('true');
    expect(soloCurse.parentElement?.getAttribute('style')).toContain('--cheer-duration: 2000ms');
    cleanup();

    installReducedMotion();
    render(PointsPopUp, {
      props: { pointsEarned: 10, curseWords: '操', textCellShare: 0.5, riseCells: 1.5 },
    });
    expect(screen.getByText('+10', { exact: true })).toBeTruthy();
    const curse = screen.getByText('操', { exact: true });
    expect(curse.classList.contains('curse-words')).toBe(true);
    expect(document.querySelector('.cheer-words')).toBeNull();
  });
});
