// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../apps/web/src/api/api-request.js';
import {
  createPlayer,
  deleteSave,
  listHighScores,
  listPersonalBests,
  listPlayerIds,
  listSlots,
  startGame,
} from '../../apps/web/src/api/game-server-api.js';
import { numberGameBrowserModule } from '../../apps/web/src/games/number-game/number-game-module.js';
import GamePage from '../../apps/web/src/pages/GamePage.svelte';

vi.mock('../../apps/web/src/api/game-server-api.js', () => ({
  createPlayer: vi.fn(),
  deleteSave: vi.fn(),
  listHighScores: vi.fn(),
  listPersonalBests: vi.fn(),
  listPlayerIds: vi.fn(),
  listSlots: vi.fn(),
  startGame: vi.fn(),
}));

const createPlayerMock = vi.mocked(createPlayer);
const deleteSaveMock = vi.mocked(deleteSave);
const listHighScoresMock = vi.mocked(listHighScores);
const listPersonalBestsMock = vi.mocked(listPersonalBests);
const listPlayerIdsMock = vi.mocked(listPlayerIds);
const listSlotsMock = vi.mocked(listSlots);
const startGameMock = vi.mocked(startGame);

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

beforeEach(() => {
  window.history.replaceState(null, '', '/games/number-game');
  createPlayerMock.mockReset();
  deleteSaveMock.mockReset();
  listHighScoresMock.mockReset();
  listPersonalBestsMock.mockReset();
  listPlayerIdsMock.mockReset();
  listSlotsMock.mockReset();
  startGameMock.mockReset();
  createPlayerMock.mockImplementation((playerId: string) => Promise.resolve(playerId));
  listHighScoresMock.mockResolvedValue([]);
  listPersonalBestsMock.mockResolvedValue([]);
  listPlayerIdsMock.mockResolvedValue(['Sam']);
  listSlotsMock.mockResolvedValue([READABLE_SAVE, { slotNumber: 2, save: null }]);
  startGameMock.mockResolvedValue(NEW_SAVE);
});

afterEach(cleanup);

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
    await fireEvent.click(screen.getByRole('button', { name: 'Sam' }));
    await fireEvent.click(await screen.findByRole('radio', { name: /Easy/ }));
    await fireEvent.click(screen.getByRole('button', { name: 'Start game' }));
    expect(startGameMock).toHaveBeenCalledWith({
      gameId: 'number-game',
      slotNumber: 2,
      playerId: 'Sam',
      options: { difficulty: 'easy' },
    });
    expect(window.location.pathname).toBe(
      '/games/number-game/slots/2/saves/323e4567-e89b-12d3-a456-426614174000',
    );
  });

  it('pages_GamePage_keeps_the_setup_open_with_the_server_message_when_a_slot_is_taken', async () => {
    startGameMock.mockRejectedValueOnce(
      new ApiError(409, 'slot-in-use', 'Slot 2 is already in use', null),
    );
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
