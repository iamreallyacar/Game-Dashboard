import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../apps/web/src/api/api-request.js';
import { createPlayer, listPlayerIds, startGame } from '../../apps/web/src/api/game-server-api.js';
import NewGameSetup from '../../apps/web/src/components/NewGameSetup.svelte';
import NumberGameOptionsForm from '../../apps/web/src/games/number-game/NumberGameOptionsForm.svelte';
import { numberGameBrowserModule } from '../../apps/web/src/games/number-game/number-game-module.js';

vi.mock('../../apps/web/src/api/game-server-api.js', () => ({
  createPlayer: vi.fn(),
  listPlayerIds: vi.fn(),
  startGame: vi.fn(),
}));

const createPlayerMock = vi.mocked(createPlayer);
const listPlayerIdsMock = vi.mocked(listPlayerIds);
const startGameMock = vi.mocked(startGame);

const OPENED_SAVE = {
  saveId: '323e4567-e89b-12d3-a456-426614174000',
  slotNumber: 2,
  playerId: 'Sam',
  lastPlayedAt: '2026-12-03T12:00:00.000Z',
  moveCount: 0,
  state: {},
};

beforeEach(() => {
  createPlayerMock.mockReset();
  listPlayerIdsMock.mockReset();
  startGameMock.mockReset();
  listPlayerIdsMock.mockResolvedValue(['Sam']);
  createPlayerMock.mockImplementation((playerId: string) => Promise.resolve(playerId));
  startGameMock.mockResolvedValue(OPENED_SAVE);
});

afterEach(cleanup);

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

    expect(startGameMock).toHaveBeenCalledWith({
      gameId: 'number-game',
      slotNumber: 2,
      playerId: 'Sam',
      options: { difficulty: 'easy' },
    });
    expect(onStarted).toHaveBeenCalledWith(OPENED_SAVE.saveId);
  });

  it('components_NewGameSetup_keeps_the_options_step_on_a_slot_in_use_error', async () => {
    startGameMock.mockRejectedValueOnce(
      new ApiError(409, 'slot-in-use', 'Slot 2 is already in use', null),
    );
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
