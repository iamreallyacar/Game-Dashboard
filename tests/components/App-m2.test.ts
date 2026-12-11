// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openSave, sendMove } from '../../apps/web/src/api/game-server-api.js';
import App from '../../apps/web/src/App.svelte';

vi.mock('../../apps/web/src/api/game-server-api.js', () => ({
  createPlayer: vi.fn(),
  deleteSave: vi.fn(),
  listHighScores: vi.fn(() => Promise.resolve([])),
  listPersonalBests: vi.fn(() => Promise.resolve([])),
  listPlayerIds: vi.fn(() => Promise.resolve([])),
  listSlots: vi.fn(() => Promise.resolve([])),
  openSave: vi.fn(),
  sendMove: vi.fn(),
  startGame: vi.fn(),
}));

const openSaveMock = vi.mocked(openSave);
const sendMoveMock = vi.mocked(sendMove);

const SAVE_ID = '123e4567-e89b-12d3-a456-426614174000';

function openPath(path: string): void {
  window.history.replaceState(null, '', path);
}

beforeEach(() => {
  openSaveMock.mockReset();
  sendMoveMock.mockReset();
  openSaveMock.mockResolvedValue({
    saveId: SAVE_ID,
    slotNumber: 2,
    playerId: 'Sam',
    lastPlayedAt: '2026-12-03T12:00:00.000Z',
    moveCount: 0,
    state: {
      cells: [1, 1, null, null, null, null, null, null, null, null],
      score: 0,
      stage: 1,
      difficulty: 'normal',
      addNumbersLeft: 5,
      hintsLeft: 3,
      reshuffleLeft: 0,
      randomState: 12345,
    },
  });
  sendMoveMock.mockResolvedValue({ gameOver: false });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('App.svelte M2', () => {
  it('App_routes_to_a_play_page_with_the_game_name_slot_and_player', async () => {
    openPath(`/games/number-game/slots/2/saves/${SAVE_ID}`);
    render(App);
    expect(await screen.findByText('Number Game, slot 2, played by Sam')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Game Dashboard' }).getAttribute('href')).toBe('/');
  });

  it('App_routes_a_slot_only_path_to_the_outdated_play_link_page', async () => {
    openPath('/games/number-game/slots/2');
    render(App);
    expect(
      await screen.findByRole('heading', { name: /link no longer opens a game/ }),
    ).toBeTruthy();
  });

  it('App_shows_not_found_for_an_unknown_save_id_or_game_id', async () => {
    for (const path of ['/games/number-game/slots/2/saves/not-a-save-id', '/games/unknown-game']) {
      openPath(path);
      render(App);
      expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeTruthy();
      cleanup();
    }
  });
});
