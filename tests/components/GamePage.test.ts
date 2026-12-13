import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { numberGameBrowserModule } from '../../apps/web/src/games/number-game/number-game-module.js';
import GamePage from '../../apps/web/src/pages/GamePage.svelte';
import {
  apiErrorResponse,
  emptyResponse,
  jsonResponse,
  stubFetch,
  type FetchStub,
} from './boundary-stubs.js';

const READABLE_SAVE = {
  slotNumber: 1,
  save: {
    saveId: '123e4567-e89b-12d3-a456-426614174000',
    playerId: 'Sam',
    lastPlayedAt: '2026-12-03T12:00:00.000Z',
    summary: { score: 840, category: 'normal', details: { stage: 6, difficulty: 'normal' } },
  },
};

const NEW_SAVE = {
  saveId: '323e4567-e89b-12d3-a456-426614174000',
  slotNumber: 2,
  playerId: 'Sam',
  lastPlayedAt: '2026-12-03T12:00:00.000Z',
  moveCount: 0,
  state: {},
};

let startGameResponse: () => Response;
let fetchStub: FetchStub;

beforeEach(() => {
  window.history.replaceState(null, '', '/games/number-game');
  startGameResponse = () => jsonResponse(NEW_SAVE, 201);
  fetchStub = stubFetch((request) => {
    if (request.method === 'GET' && request.pathname === '/api/players') {
      return jsonResponse({ playerIds: ['Sam'] });
    }
    if (request.method === 'POST' && request.pathname === '/api/players') {
      const { playerId } = request.body as { readonly playerId: string };
      return jsonResponse({ playerId }, 201);
    }
    if (request.method === 'GET' && request.pathname === '/api/games/number-game/slots') {
      return jsonResponse({ slots: [READABLE_SAVE, { slotNumber: 2, save: null }] });
    }
    if (request.method === 'POST' && request.pathname === '/api/games/number-game/slots/2') {
      return startGameResponse();
    }
    if (
      request.method === 'DELETE' &&
      request.pathname.startsWith('/api/games/number-game/slots/')
    ) {
      return emptyResponse();
    }
    if (request.method === 'GET' && request.pathname === '/api/games/number-game/high-scores') {
      return jsonResponse({ highScores: [] });
    }
    if (
      request.method === 'GET' &&
      request.pathname.startsWith('/api/games/number-game/personal-bests/')
    ) {
      return jsonResponse({ personalBests: [] });
    }
    throw new Error(`Unexpected request: ${request.method} ${request.url}`);
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('pages/GamePage.svelte M2', () => {
  it('pages_GamePage_renders_the_title_description_leaderboard_and_slot_list', async () => {
    render(GamePage, { props: { game: numberGameBrowserModule } });
    expect(screen.getByRole('heading', { name: 'Number Game', level: 1 })).toBeTruthy();
    expect(screen.getByText(numberGameBrowserModule.description)).toBeTruthy();
    expect(await screen.findByText(/No finished games yet/)).toBeTruthy();
    expect(await screen.findByRole('heading', { name: 'Slot 1' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Slot 2' })).toBeTruthy();
    expect(screen.queryByLabelText(/password/i)).toBeNull();
    expect(screen.queryByText(/sign in/i)).toBeNull();
  });

  it('pages_GamePage_navigates_to_the_play_path_when_a_readable_save_is_continued', async () => {
    render(GamePage, { props: { game: numberGameBrowserModule } });
    await fireEvent.click(await screen.findByRole('button', { name: 'Continue' }));
    expect(window.location.pathname).toBe(
      '/games/number-game/slots/1/saves/123e4567-e89b-12d3-a456-426614174000',
    );
  });

  it('pages_GamePage_starts_a_new_game_from_an_empty_slot_and_navigates_to_it', async () => {
    render(GamePage, { props: { game: numberGameBrowserModule } });
    await fireEvent.click(await screen.findByRole('button', { name: 'New Game' }));
    expect(await screen.findByRole('heading', { name: 'Pick your player ID' })).toBeTruthy();
    await fireEvent.click(await screen.findByRole('button', { name: 'Sam' }));
    await fireEvent.click(await screen.findByRole('radio', { name: /Easy/ }));
    await fireEvent.click(screen.getByRole('button', { name: 'Start game' }));
    await waitFor(() => {
      expect(window.location.pathname).toBe(
        '/games/number-game/slots/2/saves/323e4567-e89b-12d3-a456-426614174000',
      );
    });
    const startRequest = fetchStub.requests.find(
      (request) =>
        request.method === 'POST' && request.pathname === '/api/games/number-game/slots/2',
    );
    expect(startRequest?.body).toEqual({
      playerId: 'Sam',
      options: { difficulty: 'easy' },
    });
    expect(startRequest?.headers['x-device-id']).toMatch(/^[0-9a-f]{32}$/);
  });

  it('pages_GamePage_keeps_the_setup_open_with_the_server_message_when_a_slot_is_taken', async () => {
    startGameResponse = () => apiErrorResponse(409, 'slot-in-use', 'Slot 2 is already in use');
    render(GamePage, { props: { game: numberGameBrowserModule } });
    await fireEvent.click(await screen.findByRole('button', { name: 'New Game' }));
    await fireEvent.click(await screen.findByRole('button', { name: 'Sam' }));
    await screen.findByRole('button', { name: 'Start game' });
    await fireEvent.click(screen.getByRole('button', { name: 'Start game' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Slot 2 is already in use');
    expect(screen.getByRole('heading', { name: 'New game in slot 2 for Sam' })).toBeTruthy();
  });

  it('pages_GamePage_replaces_the_slot_list_with_new_game_setup_and_restores_it_on_cancel', async () => {
    render(GamePage, { props: { game: numberGameBrowserModule } });
    await fireEvent.click(await screen.findByRole('button', { name: 'New Game' }));
    expect(await screen.findByRole('heading', { name: 'New game in slot 2' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Save slots' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Slot 1' })).toBeNull();
    await fireEvent.click(screen.getByRole('button', { name: 'Back to save slots' }));
    expect(await screen.findByRole('heading', { name: 'Save slots' })).toBeTruthy();
    expect(await screen.findByRole('heading', { name: 'Slot 1' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'New game in slot 2' })).toBeNull();
  });
});
