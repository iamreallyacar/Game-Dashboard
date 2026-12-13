import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import NewGameSetup from '../../apps/web/src/components/NewGameSetup.svelte';
import NumberGameOptionsForm from '../../apps/web/src/games/number-game/NumberGameOptionsForm.svelte';
import { numberGameBrowserModule } from '../../apps/web/src/games/number-game/number-game-module.js';
import { apiErrorResponse, jsonResponse, stubFetch, type FetchStub } from './boundary-stubs.js';

const OPENED_SAVE = {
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
  startGameResponse = () => jsonResponse(OPENED_SAVE, 201);
  fetchStub = stubFetch((request) => {
    if (request.method === 'GET' && request.pathname === '/api/players') {
      return jsonResponse({ playerIds: ['Sam'] });
    }
    if (request.method === 'POST' && request.pathname === '/api/players') {
      const { playerId } = request.body as { readonly playerId: string };
      return jsonResponse({ playerId }, 201);
    }
    if (request.method === 'POST' && request.pathname === '/api/games/number-game/slots/2') {
      return startGameResponse();
    }
    throw new Error(`Unexpected request: ${request.method} ${request.url}`);
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function pickSam(): Promise<void> {
  await fireEvent.click(await screen.findByRole('button', { name: 'Sam' }));
  await screen.findByRole('button', { name: 'Start game' });
}

describe('components/NewGameSetup.svelte', () => {
  it('components_NewGameSetup_loads_the_options_only_after_a_player_is_picked', () => {
    const loadOptions = vi.fn(() => numberGameBrowserModule.loadNewGameOptionsForm());
    render(NewGameSetup, {
      props: {
        game: { ...numberGameBrowserModule, loadNewGameOptionsForm: loadOptions },
        slotNumber: 2,
        onStarted: vi.fn(),
        onCancel: vi.fn(),
      },
    });
    expect(screen.getByRole('heading', { name: 'Pick your player ID' })).toBeTruthy();
    expect(loadOptions).not.toHaveBeenCalled();
  });

  it('components_NewGameSetup_collects_a_player_and_options_and_reports_the_new_save_id', async () => {
    const loadOptions = vi.fn(() => numberGameBrowserModule.loadNewGameOptionsForm());
    const onStarted = vi.fn();
    render(NewGameSetup, {
      props: {
        game: { ...numberGameBrowserModule, loadNewGameOptionsForm: loadOptions },
        slotNumber: 2,
        onStarted,
        onCancel: vi.fn(),
      },
    });
    expect(screen.getByRole('heading', { name: 'Pick your player ID' })).toBeTruthy();
    await pickSam();
    expect(loadOptions).toHaveBeenCalledTimes(1);
    await fireEvent.click(screen.getByRole('radio', { name: /Easy/ }));
    await fireEvent.click(screen.getByRole('button', { name: 'Start game' }));

    await waitFor(() => {
      expect(onStarted).toHaveBeenCalledWith(OPENED_SAVE.saveId);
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

  it('components_NewGameSetup_keeps_the_options_step_on_a_slot_in_use_error', async () => {
    startGameResponse = () => apiErrorResponse(409, 'slot-in-use', 'Slot 2 is already in use');
    const onStarted = vi.fn();
    const onCancel = vi.fn();
    render(NewGameSetup, {
      props: { game: numberGameBrowserModule, slotNumber: 2, onStarted, onCancel },
    });
    await pickSam();
    await fireEvent.click(screen.getByRole('button', { name: 'Start game' }));

    expect((await screen.findByRole('alert')).textContent).toContain('Slot 2 is already in use');
    expect(screen.getByRole('heading', { name: 'New game in slot 2 for Sam' })).toBeTruthy();
    expect(onStarted).not.toHaveBeenCalled();

    await fireEvent.click(screen.getByRole('button', { name: 'Pick another player' }));
    expect(screen.getByRole('heading', { name: 'Pick your player ID' })).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    await fireEvent.click(screen.getByRole('button', { name: 'Back to save slots' }));
    expect(onCancel).toHaveBeenCalled();
  });

  it('components_NewGameSetup_shows_an_options_load_error_and_retries', async () => {
    const loadOptions = vi
      .fn(() => numberGameBrowserModule.loadNewGameOptionsForm())
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValue(NumberGameOptionsForm);
    render(NewGameSetup, {
      props: {
        game: { ...numberGameBrowserModule, loadNewGameOptionsForm: loadOptions },
        slotNumber: 2,
        onStarted: vi.fn(),
        onCancel: vi.fn(),
      },
    });
    await fireEvent.click(await screen.findByRole('button', { name: 'Sam' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Could not load the options');
    await fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('button', { name: 'Start game' })).toBeTruthy();
    expect(loadOptions).toHaveBeenCalledTimes(2);
  });
});
