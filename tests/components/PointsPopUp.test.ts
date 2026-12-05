// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import PointsPopUp from '../../apps/web/src/components/PointsPopUp.svelte';

afterEach(cleanup);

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
});
