// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openSave } from '../../apps/web/src/api/game-server-api.js';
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
const SAVE_ID = '123e4567-e89b-12d3-a456-426614174000';

function openPath(path: string): void {
  window.history.replaceState(null, '', path);
}

beforeEach(() => {
  openSaveMock.mockReset();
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
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('App.svelte M5 (SYS-23)', () => {
  it('App_shows_the_one_header_mute_control_on_the_dashboard_game_play_outdated_play_link_and_not_found_pages', async () => {
    const paths = [
      '/',
      '/games/number-game',
      `/games/number-game/slots/2/saves/${SAVE_ID}`,
      '/games/number-game/slots/2',
      '/unknown/path',
    ];

    for (const path of paths) {
      openPath(path);
      render(App);
      const controls = await screen.findAllByRole('button', { name: 'Sound on. Mute sound' });
      expect(controls).toHaveLength(1);
      cleanup();
    }
  });
});
