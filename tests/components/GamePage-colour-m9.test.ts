// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createPlayer,
  deleteSave,
  listHighScores,
  listPersonalBests,
  listPlayerIds,
  listSlots,
  startGame,
} from '../../apps/web/src/api/game-server-api.js';
import { colourGameBrowserModule } from '../../apps/web/src/games/colour-game/colour-game-module.js';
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

const NEW_SAVE = {
  saveId: '423e4567-e89b-12d3-a456-426614174000',
  slotNumber: 1,
  playerId: 'Sam',
  lastPlayedAt: '2026-12-12T12:00:00.000Z',
  moveCount: 0,
  state: {
    cells: Array.from({ length: 100 }, () => 'red'),
    score: 0,
    tilesLeft: 100,
    difficulty: 'hard',
    randomState: 12345,
  },
};

beforeEach(() => {
  window.history.replaceState(null, '', '/games/colour-game');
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
  listSlotsMock.mockResolvedValue([{ slotNumber: 1, save: null }]);
  startGameMock.mockResolvedValue(NEW_SAVE);
});

afterEach(cleanup);

describe('pages/GamePage.svelte Colour Game', () => {
  it('pages_GamePage_starts_a_colour_game_after_a_player_and_difficulty_are_chosen_and_navigates_to_it', async () => {
    render(GamePage, { props: { game: colourGameBrowserModule } });
    expect(screen.getByRole('heading', { name: 'Colour Game', level: 1 })).toBeTruthy();

    await fireEvent.click(await screen.findByRole('button', { name: 'New Game' }));
    await fireEvent.click(await screen.findByRole('button', { name: 'Sam' }));
    await fireEvent.click(await screen.findByRole('radio', { name: /Hard/ }));
    await fireEvent.click(screen.getByRole('button', { name: 'Start game' }));

    expect(startGameMock).toHaveBeenCalledWith({
      gameId: 'colour-game',
      slotNumber: 1,
      playerId: 'Sam',
      options: { difficulty: 'hard' },
    });
    expect(window.location.pathname).toBe(
      '/games/colour-game/slots/1/saves/423e4567-e89b-12d3-a456-426614174000',
    );
  });
});
