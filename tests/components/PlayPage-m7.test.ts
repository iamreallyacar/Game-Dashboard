// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { OpenedSave } from '@local/game-server-api';
import { ApiError, NetworkError } from '../../apps/web/src/api/api-request.js';
import { openSave, sendMove } from '../../apps/web/src/api/game-server-api.js';
import { blockGameBrowserModule } from '../../apps/web/src/games/block-game/block-game-module.js';
import { numberGameBrowserModule } from '../../apps/web/src/games/number-game/number-game-module.js';
import PlayPage from '../../apps/web/src/pages/PlayPage.svelte';
import { cellsFromRows as blockCellsFromRows } from '../../packages/block-game/src/test-support.js';
import { stubBlockBoardMetrics } from './block-game-board-metrics.js';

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

const SAVE_ID = '523e4567-e89b-12d3-a456-426614174000';
const OPENED_SAVE: OpenedSave = {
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
const INVERTED_CHECKERBOARD_ROWS = Array.from({ length: 10 }, (_, row) =>
  row % 2 === 0 ? '.0.0.0.0.0' : '0.0.0.0.0.',
);
const BLOCK_SAVE: OpenedSave = {
  saveId: SAVE_ID,
  slotNumber: 2,
  playerId: 'Sam',
  lastPlayedAt: '2026-12-03T12:00:00.000Z',
  moveCount: 0,
  state: {
    cells: blockCellsFromRows(INVERTED_CHECKERBOARD_ROWS),
    slots: ['single', 'square-2', null],
    score: 419,
    streak: 0,
    linesCleared: 17,
    shapesPlaced: 1,
    randomState: 12345,
  },
};

interface Deferred<Value> {
  readonly promise: Promise<Value>;
  resolve(value: Value): void;
}

function deferred<Value>(): Deferred<Value> {
  let resolve!: (value: Value) => void;
  const promise = new Promise<Value>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

function renderPlayPage(game = numberGameBrowserModule): void {
  render(PlayPage, {
    props: { game, slotNumber: 2, saveId: SAVE_ID },
  });
}

async function startARefusedMove(): Promise<void> {
  await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 1: 1' }));
  await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 2: 1' }));
}

async function placeTheLastBlock(): Promise<void> {
  const slot = document.querySelector('li.slot');
  if (!(slot instanceof HTMLElement)) {
    throw new Error('The play screen must show a shape slot');
  }
  await fireEvent.pointerDown(slot, {
    pointerId: 1,
    button: 0,
    pointerType: 'mouse',
    clientX: 0,
    clientY: 0,
  });
  await fireEvent.pointerMove(window, { pointerId: 1, clientX: 9, clientY: 9 });
  await fireEvent.pointerUp(window, { pointerId: 1, clientX: 9, clientY: 9 });
  await tick();
}

beforeEach(() => {
  stubBlockBoardMetrics();
  openSaveMock.mockReset();
  sendMoveMock.mockReset();
  openSaveMock.mockResolvedValue(OPENED_SAVE);
  sendMoveMock.mockResolvedValue({ gameOver: false });
  Object.defineProperty(HTMLElement.prototype, 'setPointerCapture', {
    configurable: true,
    value: () => undefined,
  });
});

afterEach(cleanup);

async function expectNewestOpenToSurvive(openButton: HTMLElement): Promise<void> {
  const staleOpen = deferred<OpenedSave>();
  const newestOpen = deferred<OpenedSave>();
  openSaveMock
    .mockImplementationOnce(() => staleOpen.promise)
    .mockImplementationOnce(() => newestOpen.promise);

  openButton.click();
  openButton.click();

  newestOpen.resolve({ ...OPENED_SAVE, playerId: 'Newest', moveCount: 5 });
  await screen.findByText('Number Game, slot 2, played by Newest');
  staleOpen.resolve({ ...OPENED_SAVE, playerId: 'Stale', moveCount: 0 });
  await vi.waitFor(() => {
    expect(screen.queryByText('Number Game, slot 2, played by Stale')).toBeNull();
  });

  sendMoveMock.mockReset();
  sendMoveMock.mockRejectedValueOnce(new NetworkError('offline'));
  sendMoveMock.mockResolvedValue({ gameOver: false });
  vi.useFakeTimers();
  try {
    await startARefusedMove();
    await vi.advanceTimersByTimeAsync(0);
    expect(sendMoveMock).toHaveBeenCalledTimes(1);

    cleanup();
    expect(sendMoveMock).toHaveBeenCalledTimes(2);
    expect(sendMoveMock.mock.calls.at(-1)?.[2]).toBe(5);
  } finally {
    vi.useRealTimers();
  }
}

describe('pages/PlayPage.svelte M7 (SYS-4)', () => {
  it('pages_PlayPage_ignores_an_earlier_open_that_finishes_after_a_newer_reload_so_it_never_replaces_the_newest_request', async () => {
    renderPlayPage();
    await screen.findByText('Number Game, slot 2, played by Sam');
    sendMoveMock.mockRejectedValueOnce(
      new ApiError(422, 'move-refused', 'Move refused', 'not-a-pair'),
    );
    await startARefusedMove();
    const reload = await screen.findByRole('button', { name: 'Reload game' });
    await expectNewestOpenToSurvive(reload);
  });

  it('pages_PlayPage_ignores_an_earlier_open_that_finishes_after_a_newer_try_again_so_it_never_replaces_the_newest_request', async () => {
    openSaveMock.mockRejectedValueOnce(new NetworkError('offline'));
    renderPlayPage();
    const tryAgain = await screen.findByRole('button', { name: 'Try again' });
    await expectNewestOpenToSurvive(tryAgain);
  });
});

describe('pages/PlayPage.svelte M7 game-ending save (T-58, SYS-5)', () => {
  it('pages_PlayPage_keeps_the_game_over_panel_usable_after_a_retried_game_ending_move_receives_save_gone', async () => {
    openSaveMock.mockResolvedValue(BLOCK_SAVE);
    sendMoveMock
      .mockRejectedValueOnce(new NetworkError('offline'))
      .mockRejectedValueOnce(new ApiError(410, 'save-gone', 'The game ended', null));
    renderPlayPage(blockGameBrowserModule);
    await screen.findByText('Block Game, slot 2, played by Sam');

    vi.useFakeTimers();
    try {
      await placeTheLastBlock();
      await vi.advanceTimersByTimeAsync(0);
      expect(screen.getByText(/could not be saved/)).toBeTruthy();

      await vi.advanceTimersByTimeAsync(1000);
      await tick();

      expect(screen.getByRole('heading', { name: 'Game over' })).toBeTruthy();
      expect(screen.queryByText(/This game has ended or was replaced/)).toBeNull();
      expect(screen.getByRole('link', { name: 'New Game' }).closest('[inert]')).toBeNull();
      expect(sendMoveMock).toHaveBeenCalledTimes(2);
      expect(sendMoveMock.mock.calls.at(-1)?.[2]).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
});
