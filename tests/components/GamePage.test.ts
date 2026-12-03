// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { numberGameBrowserModule } from '../../apps/web/src/games/number-game/number-game-module.js';
import GamePage from '../../apps/web/src/pages/GamePage.svelte';

function stubServer(options: { readonly failPlayers?: boolean } = {}): void {
  vi.stubGlobal(
    'fetch',
    vi.fn((path: string) => {
      if (path.startsWith('/api/players')) {
        return options.failPlayers === true
          ? Promise.reject(new Error('network down'))
          : Promise.resolve(Response.json({ playerIds: ['Sam'] }));
      }
      if (path.endsWith('/slots')) {
        return Promise.resolve(Response.json({ slots: [] }));
      }
      if (path.includes('/high-scores')) {
        return Promise.resolve(Response.json({ highScores: [] }));
      }
      return Promise.resolve(
        Response.json({ error: 'not-found', message: 'Missing' }, { status: 404 }),
      );
    }),
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('pages/GamePage.svelte', () => {
  it('pages_GamePage_renders_the_game_title_description_and_player_picker', async () => {
    stubServer();
    render(GamePage, { props: { game: numberGameBrowserModule } });
    expect(screen.getByRole('heading', { name: 'Number Game', level: 1 })).toBeTruthy();
    expect(screen.getByText(numberGameBrowserModule.description)).toBeTruthy();
    expect(await screen.findByRole('heading', { name: 'Pick your player ID' })).toBeTruthy();
    expect(screen.queryByLabelText(/password/i)).toBeNull();
  });

  it('pages_GamePage_shows_the_picked_player_id', async () => {
    stubServer();
    render(GamePage, { props: { game: numberGameBrowserModule } });
    const sam = await screen.findByRole('button', { name: 'Sam' });
    sam.click();
    expect(await screen.findByText(/Sam/, { selector: 'p, dd, span' })).toBeTruthy();
  });

  it('pages_GamePage_surfaces_player_list_errors_without_crashing', async () => {
    stubServer({ failPlayers: true });
    render(GamePage, { props: { game: numberGameBrowserModule } });
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Number Game', level: 1 })).toBeTruthy();
  });
});
