// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, NetworkError } from '../../apps/web/src/api/api-request.js';
import { openSave, sendMove } from '../../apps/web/src/api/game-server-api.js';
import { numberGameBrowserModule } from '../../apps/web/src/games/number-game/number-game-module.js';
import PlayPage from '../../apps/web/src/pages/PlayPage.svelte';

vi.mock('../../apps/web/src/api/game-server-api.js', () => ({
  openSave: vi.fn(),
  sendMove: vi.fn(),
}));

vi.mock('../../apps/web/src/audio/sound-player.js', () => ({
  getSoundPlayer: () => ({ preload: vi.fn(), play: () => null }),
  toneSound: () => ({ kind: 'tone' }),
  layeredSound: () => ({ kind: 'layered' }),
  clipSound: () => ({ kind: 'clip' }),
  spokenClipSound: () => ({ kind: 'spoken-clip' }),
  oneOfSound: () => ({ kind: 'one-of' }),
}));

const openSaveMock = vi.mocked(openSave);
const sendMoveMock = vi.mocked(sendMove);

const SAVE_ID = '123e4567-e89b-12d3-a456-426614174000';
const OPENED_SAVE = {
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
};

beforeEach(() => {
  openSaveMock.mockReset();
  sendMoveMock.mockReset();
  openSaveMock.mockResolvedValue(OPENED_SAVE);
  sendMoveMock.mockResolvedValue({ gameOver: false });
});

afterEach(cleanup);

function renderPlayPage(): void {
  render(PlayPage, {
    props: { game: numberGameBrowserModule, slotNumber: 2, saveId: SAVE_ID },
  });
}

describe('pages/PlayPage.svelte M2', () => {
  it('pages_PlayPage_opens_the_save_and_passes_accepted_moves_to_the_queue', async () => {
    renderPlayPage();
    expect(await screen.findByText('Number Game, slot 2, played by Sam')).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 1: 1' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 2: 1' }));
    await vi.waitFor(() => {
      expect(sendMoveMock).toHaveBeenCalledWith(
        { gameId: 'number-game', slotNumber: 2, saveId: SAVE_ID },
        { type: 'match', firstIndex: 0, secondIndex: 1 },
        0,
      );
    });
  });

  it('pages_PlayPage_shows_the_game_over_notice_for_a_missing_save', async () => {
    openSaveMock.mockRejectedValueOnce(new ApiError(410, 'save-gone', 'The game ended', null));
    renderPlayPage();
    expect(await screen.findByRole('heading', { name: 'This game is over' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Save Slots' }).getAttribute('href')).toBe(
      '/games/number-game',
    );
    expect(screen.queryByRole('button', { name: /reload/i })).toBeNull();
  });

  it('pages_PlayPage_shows_the_retry_load_message_for_an_unreachable_server', async () => {
    openSaveMock.mockRejectedValueOnce(new NetworkError('network down'));
    renderPlayPage();
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Could not load slot 2: network down',
    );
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Save Slots' }).getAttribute('href')).toBe(
      '/games/number-game',
    );
  });

  it('pages_PlayPage_shows_the_save_gone_and_out_of_sync_notices', async () => {
    sendMoveMock.mockRejectedValueOnce(new ApiError(410, 'save-gone', 'The game ended', null));
    renderPlayPage();
    await screen.findByText('Number Game, slot 2, played by Sam');
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 1: 1' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 2: 1' }));
    expect(await screen.findByText(/ended or was replaced/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Save Slots' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /reload/i })).toBeNull();
    cleanup();

    sendMoveMock.mockRejectedValueOnce(
      new ApiError(422, 'move-refused', 'Move refused', 'not-a-pair'),
    );
    renderPlayPage();
    await screen.findByText('Number Game, slot 2, played by Sam');
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 1: 1' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 2: 1' }));
    expect(await screen.findByText(/did not accept the last move/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reload game' })).toBeTruthy();
  });

  it('pages_PlayPage_shows_the_opened_elsewhere_notice_when_saving_stops', async () => {
    sendMoveMock.mockRejectedValueOnce(
      new ApiError(409, 'opened-elsewhere', 'Opened elsewhere', null),
    );
    renderPlayPage();
    await screen.findByText('Number Game, slot 2, played by Sam');
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 1: 1' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 2: 1' }));
    expect(await screen.findByText(/opened on another device/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Continue here' })).toBeTruthy();
  });
});
