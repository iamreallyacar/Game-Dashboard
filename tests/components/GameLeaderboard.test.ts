import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import GameLeaderboard from '../../apps/web/src/components/GameLeaderboard.svelte';
import { blockGameBrowserModule } from '../../apps/web/src/games/block-game/block-game-module.js';
import { numberGameBrowserModule } from '../../apps/web/src/games/number-game/number-game-module.js';
import { jsonResponse, stubFetch, type FetchStub } from './boundary-stubs.js';

let failNextPlayersRequest = false;
let fetchStub: FetchStub;

beforeEach(() => {
  failNextPlayersRequest = false;
  fetchStub = stubFetch((request) => {
    if (request.method === 'GET' && request.pathname === '/api/players') {
      if (failNextPlayersRequest) {
        failNextPlayersRequest = false;
        throw new TypeError('network down');
      }
      return jsonResponse({ playerIds: ['Sam'] });
    }
    if (request.method === 'GET' && request.pathname.endsWith('/high-scores')) {
      return jsonResponse({ highScores: [] });
    }
    if (request.method === 'GET' && request.pathname.includes('/personal-bests/')) {
      return jsonResponse({ personalBests: [] });
    }
    throw new Error(`Unexpected request: ${request.method} ${request.url}`);
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('components/GameLeaderboard.svelte', () => {
  it('components_GameLeaderboard_shows_all_and_each_category_for_several_categories', async () => {
    render(GameLeaderboard, { props: { game: numberGameBrowserModule } });
    expect(await screen.findByText(/No finished games yet/)).toBeTruthy();
    const filter = screen.getByLabelText('Show');
    expect([...filter.querySelectorAll('option')].map((option) => option.textContent)).toEqual([
      'All',
      'Easy',
      'Normal',
      'Hard',
    ]);
    await fireEvent.change(filter, { target: { value: 'hard' } });
    await waitFor(() => {
      expect(
        fetchStub.requests.some(
          (request) =>
            request.method === 'GET' &&
            request.pathname === '/api/games/number-game/high-scores' &&
            request.searchParams.get('category') === 'hard',
        ),
      ).toBe(true);
    });
  });

  it('components_GameLeaderboard_shows_no_filter_for_one_category_and_loads_personal_bests', async () => {
    render(GameLeaderboard, { props: { game: blockGameBrowserModule } });
    expect(await screen.findByText(/No finished games yet/)).toBeTruthy();
    expect(screen.queryByLabelText('Show')).toBeNull();
    expect(
      fetchStub.requests.some(
        (request) =>
          request.method === 'GET' &&
          request.pathname === '/api/games/block-game/high-scores' &&
          request.searchParams.get('category') === 'standard',
      ),
    ).toBe(true);

    const playerSelect = screen.getByLabelText('Personal bests of');
    await fireEvent.change(playerSelect, { target: { value: 'Sam' } });
    expect(await screen.findByText(/Sam has no finished games yet/)).toBeTruthy();
    expect(
      fetchStub.requests.some(
        (request) =>
          request.method === 'GET' &&
          request.pathname === '/api/games/block-game/personal-bests/Sam',
      ),
    ).toBe(true);
  });

  it('components_GameLeaderboard_shows_a_player_list_error_while_the_table_keeps_working', async () => {
    failNextPlayersRequest = true;
    render(GameLeaderboard, { props: { game: numberGameBrowserModule } });
    expect(await screen.findByText(/No finished games yet/)).toBeTruthy();
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Could not load the player IDs',
    );
  });
});
