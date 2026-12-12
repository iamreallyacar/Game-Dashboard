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

const SAVE_ID = '423e4567-e89b-12d3-a456-426614174000';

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
    lastPlayedAt: '2026-12-12T12:00:00.000Z',
    moveCount: 0,
    state: {
      cells: Array.from({ length: 100 }, () => 'red'),
      score: 1450,
      tilesLeft: 100,
      difficulty: 'normal',
      randomState: 12345,
    },
  });
  sendMoveMock.mockResolvedValue({ gameOver: false });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('App.svelte Colour Game', () => {
  it('App_routes_the_dashboard_all_three_game_pages_and_every_compatibility_address_with_the_title_link', async () => {
    openPath('/');
    render(App);
    for (const name of ['Number Game', 'Block Game', 'Colour Game']) {
      expect(await screen.findByRole('heading', { name })).toBeTruthy();
    }
    cleanup();

    for (const [path, name] of [
      ['/games/number-game', 'Number Game'],
      ['/games/block-game', 'Block Game'],
      ['/games/colour-game', 'Colour Game'],
      ['/games/number-game/new', 'Number Game'],
      ['/games/number-game/load', 'Number Game'],
      ['/games/number-game/high-scores', 'Number Game'],
      ['/games/block-game/new', 'Block Game'],
      ['/games/block-game/load', 'Block Game'],
      ['/games/block-game/high-scores', 'Block Game'],
      ['/games/colour-game/new', 'Colour Game'],
      ['/games/colour-game/load', 'Colour Game'],
      ['/games/colour-game/high-scores', 'Colour Game'],
    ] as const) {
      openPath(path);
      render(App);
      expect(await screen.findByRole('heading', { name, level: 1 })).toBeTruthy();
      expect(screen.getByRole('link', { name: 'Game Dashboard' }).getAttribute('href')).toBe('/');
      cleanup();
    }

    openPath('/games/colour-game/slots/2');
    render(App);
    expect(
      await screen.findByRole('heading', { name: /link no longer opens a game/ }),
    ).toBeTruthy();
    cleanup();

    openPath('/games/unknown-game');
    render(App);
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeTruthy();
  });

  it('App_routes_a_colour_game_play_path_to_its_play_page_without_sign_in_controls', async () => {
    openPath(`/games/colour-game/slots/2/saves/${SAVE_ID}`);
    render(App);
    expect(await screen.findByText('Colour Game, slot 2, played by Sam')).toBeTruthy();
    expect(screen.queryByLabelText(/password/i)).toBeNull();
    expect(screen.queryByText(/sign in/i)).toBeNull();
  });
});
