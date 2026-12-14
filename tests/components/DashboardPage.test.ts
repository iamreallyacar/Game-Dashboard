import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { createBrowserGameRegistry } from '../../apps/web/src/games/create-browser-game-registry.js';
import DashboardPage from '../../apps/web/src/pages/DashboardPage.svelte';

afterEach(cleanup);

describe('pages/DashboardPage.svelte', () => {
  it('pages_DashboardPage_renders_all_three_games_with_names_descriptions_and_links', () => {
    const games = createBrowserGameRegistry().listGames();
    render(DashboardPage, { props: { games } });
    for (const game of ['Number Game', 'Block Game', 'Colour Game']) {
      expect(screen.getByRole('heading', { name: game })).toBeTruthy();
    }
    for (const game of games) {
      expect(screen.getByText(game.description)).toBeTruthy();
    }
    expect(screen.getByRole('link', { name: /Number Game/ }).getAttribute('href')).toBe(
      '/games/number-game',
    );
    expect(screen.getByRole('link', { name: /Block Game/ }).getAttribute('href')).toBe(
      '/games/block-game',
    );
    expect(screen.getByRole('link', { name: /Colour Game/ }).getAttribute('href')).toBe(
      '/games/colour-game',
    );
  });
});
