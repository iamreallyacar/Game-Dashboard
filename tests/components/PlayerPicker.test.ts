import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PlayerPicker from '../../apps/web/src/components/PlayerPicker.svelte';
import {
  apiErrorResponse,
  jsonResponse,
  stubFetch,
  type FetchStub,
  type RecordedFetchRequest,
} from './boundary-stubs.js';

let listPlayersHandler: () => Response;
let createPlayerHandler: (request: RecordedFetchRequest) => Response;
let fetchStub: FetchStub;

beforeEach(() => {
  listPlayersHandler = () => jsonResponse({ playerIds: [] });
  createPlayerHandler = (request) => {
    const { playerId } = request.body as { readonly playerId: string };
    return jsonResponse({ playerId }, 201);
  };
  fetchStub = stubFetch((request) => {
    if (request.method === 'GET' && request.pathname === '/api/players') {
      return listPlayersHandler();
    }
    if (request.method === 'POST' && request.pathname === '/api/players') {
      return createPlayerHandler(request);
    }
    throw new Error(`Unexpected request: ${request.method} ${request.url}`);
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function requireForm(container: HTMLElement): HTMLFormElement {
  const form = container.querySelector('form');
  if (!(form instanceof HTMLFormElement)) {
    throw new Error('PlayerPicker did not render its create form');
  }
  return form;
}

describe('components/PlayerPicker.svelte', () => {
  it('components_PlayerPicker_lists_players_and_picks_one_without_a_password', async () => {
    listPlayersHandler = () => jsonResponse({ playerIds: ['Ana', 'Sam'] });
    const onPick = vi.fn();
    render(PlayerPicker, { props: { onPick } });
    const sam = await screen.findByRole('button', { name: 'Sam' });
    await fireEvent.click(sam);
    expect(onPick).toHaveBeenCalledWith('Sam');
    expect(screen.queryByLabelText(/password/i)).toBeNull();
  });

  it('components_PlayerPicker_creates_a_valid_new_player', async () => {
    const onPick = vi.fn();
    render(PlayerPicker, { props: { onPick } });
    const input = screen.getByLabelText('New player ID');
    await fireEvent.input(input, { target: { value: 'Ana Lee' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Create and use' }));
    await waitFor(() => {
      expect(onPick).toHaveBeenCalledWith('Ana Lee');
    });
    expect(
      fetchStub.requests.some(
        (request) =>
          request.method === 'POST' &&
          request.pathname === '/api/players' &&
          JSON.stringify(request.body) === JSON.stringify({ playerId: 'Ana Lee' }),
      ),
    ).toBe(true);
  });

  it('components_PlayerPicker_refuses_invalid_names_without_changing_the_list', async () => {
    listPlayersHandler = () => jsonResponse({ playerIds: ['Sam'] });
    const onPick = vi.fn();
    const { container } = render(PlayerPicker, { props: { onPick } });
    await screen.findByRole('button', { name: 'Sam' });
    const form = requireForm(container);
    for (const playerId of ['', ' Sam', 'Sam ', 'Sam  Lee', 'a'.repeat(25), 'Sam<script>']) {
      const input = screen.getByLabelText('New player ID');
      await fireEvent.input(input, { target: { value: playerId } });
      await fireEvent.submit(form);
      expect(await screen.findByRole('alert')).toBeTruthy();
      expect(onPick).not.toHaveBeenCalled();
    }
    expect(screen.getByRole('button', { name: 'Sam' })).toBeTruthy();
    expect(fetchStub.requests.filter((request) => request.method === 'POST')).toHaveLength(0);
  });

  it('components_PlayerPicker_refuses_a_duplicate_name_in_another_case', async () => {
    listPlayersHandler = () => jsonResponse({ playerIds: ['Sam'] });
    createPlayerHandler = () =>
      apiErrorResponse(409, 'player-exists', "The player ID 'sam' is already taken");
    const onPick = vi.fn();
    const { container } = render(PlayerPicker, { props: { onPick } });
    await screen.findByRole('button', { name: 'Sam' });
    const input = screen.getByLabelText('New player ID');
    await fireEvent.input(input, { target: { value: 'sam' } });
    await fireEvent.submit(requireForm(container));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('already taken');
    expect(screen.getByRole('button', { name: 'Sam' })).toBeTruthy();
    expect(onPick).not.toHaveBeenCalled();
  });

  it('components_PlayerPicker_shows_the_empty_message_and_retries_a_failed_list', async () => {
    let callCount = 0;
    listPlayersHandler = () => {
      callCount += 1;
      if (callCount === 1) {
        throw new TypeError('network down');
      }
      if (callCount === 2) {
        return jsonResponse({ playerIds: ['Sam'] });
      }
      return jsonResponse({ playerIds: [] });
    };
    render(PlayerPicker, { props: { onPick: vi.fn() } });
    expect(await screen.findByRole('alert')).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('button', { name: 'Sam' })).toBeTruthy();
    cleanup();

    render(PlayerPicker, { props: { onPick: vi.fn() } });
    expect(await screen.findByText(/No player IDs yet/)).toBeTruthy();
  });
});
