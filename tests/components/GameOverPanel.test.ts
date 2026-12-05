// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import GameOverPanel from '../../apps/web/src/components/GameOverPanel.svelte';

afterEach(cleanup);

describe('components/GameOverPanel.svelte', () => {
  it('GameOverPanel_shows_the_reason_the_final_result_and_working_new_game_and_dashboard_links', () => {
    render(GameOverPanel, {
      props: {
        reason: 'No pairs are left and Add Numbers is used up.',
        finalResult: 'Final score 120 on stage 3',
        newGamePath: '/games/number-game',
        dashboardPath: '/',
      },
    });
    expect(screen.getByRole('heading', { name: 'Game over' })).toBeTruthy();
    expect(screen.getByText('No pairs are left and Add Numbers is used up.')).toBeTruthy();
    expect(screen.getByText('Final score 120 on stage 3')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'New Game' }).getAttribute('href')).toBe(
      '/games/number-game',
    );
    expect(screen.getByRole('link', { name: 'Dashboard' }).getAttribute('href')).toBe('/');
    expect(
      screen
        .getByRole('heading', { name: 'Game over' })
        .closest('section')
        ?.getAttribute('aria-live'),
    ).toBe('polite');
  });

  it('GameOverPanel_uses_a_supplied_new_game_label', () => {
    render(GameOverPanel, {
      props: {
        reason: 'The game ended.',
        finalResult: 'Final score 0',
        newGamePath: '/games/block-game',
        dashboardPath: '/',
        newGameLabel: 'Play again',
      },
    });
    expect(screen.getByRole('link', { name: 'Play again' })).toBeTruthy();
  });
});
