// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../apps/web/src/api/api-request.js';
import { createPlayer, listPlayerIds } from '../../apps/web/src/api/game-server-api.js';
import PlayerPicker from '../../apps/web/src/components/PlayerPicker.svelte';

vi.mock('../../apps/web/src/api/game-server-api.js', () => ({
  listPlayerIds: vi.fn(),
  createPlayer: vi.fn(),
}));

const listPlayerIdsMock = vi.mocked(listPlayerIds);
const createPlayerMock = vi.mocked(createPlayer);

beforeEach(() => {
  listPlayerIdsMock.mockReset();
  createPlayerMock.mockReset();
  listPlayerIdsMock.mockResolvedValue([]);
  createPlayerMock.mockImplementation((playerId: string) => Promise.resolve(playerId));
});

afterEach(cleanup);

function requireForm(container: HTMLElement): HTMLFormElement {
  const form = container.querySelector('form');
  if (!(form instanceof HTMLFormElement)) {
    throw new Error('PlayerPicker did not render its create form');
  }
  return form;
}

describe('components/PlayerPicker.svelte', () => {
  it('components_PlayerPicker_lists_players_and_picks_one_without_a_password', async () => {
    listPlayerIdsMock.mockResolvedValue(['Ana', 'Sam']);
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
    expect(createPlayerMock).toHaveBeenCalledWith('Ana Lee');
    await waitFor(() => {
      expect(onPick).toHaveBeenCalledWith('Ana Lee');
    });
  });

  it('components_PlayerPicker_refuses_invalid_names_without_changing_the_list', async () => {
    listPlayerIdsMock.mockResolvedValue(['Sam']);
    createPlayerMock.mockImplementation((playerId: string) => {
      const valid =
        playerId === playerId.trim() &&
        playerId.length <= 24 &&
        /^[\p{L}\p{N}_.-]+( [\p{L}\p{N}_.-]+)*$/u.test(playerId);
      return valid
        ? Promise.resolve(playerId)
        : Promise.reject(new Error(`The player ID '${playerId}' is not valid`));
    });
    const onPick = vi.fn();
    const { container } = render(PlayerPicker, { props: { onPick } });
    const form = requireForm(container);
    for (const playerId of ['', ' Sam', 'Sam ', 'Sam  Lee', 'a'.repeat(25), 'Sam<script>']) {
      const input = screen.getByLabelText('New player ID');
      await fireEvent.input(input, { target: { value: playerId } });
      await fireEvent.submit(form);
      expect(await screen.findByRole('alert')).toBeTruthy();
      expect(onPick).not.toHaveBeenCalled();
    }
    expect(screen.getByRole('button', { name: 'Sam' })).toBeTruthy();
  });

  it('components_PlayerPicker_refuses_a_duplicate_name_in_another_case', async () => {
    listPlayerIdsMock.mockResolvedValue(['Sam']);
    createPlayerMock.mockRejectedValue(
      new ApiError(409, 'player-exists', "The player ID 'sam' is already taken", null),
    );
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
    listPlayerIdsMock.mockRejectedValueOnce(new Error('network down'));
    listPlayerIdsMock.mockResolvedValueOnce(['Sam']);
    render(PlayerPicker, { props: { onPick: vi.fn() } });
    expect(await screen.findByRole('alert')).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('button', { name: 'Sam' })).toBeTruthy();
    cleanup();

    listPlayerIdsMock.mockResolvedValue([]);
    render(PlayerPicker, { props: { onPick: vi.fn() } });
    expect(await screen.findByText(/No player IDs yet/)).toBeTruthy();
  });
});
