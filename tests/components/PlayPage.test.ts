import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { OpenedSave } from '@local/game-server-api';
import { blockGameBrowserModule } from '../../apps/web/src/games/block-game/block-game-module.js';
import { numberGameBrowserModule } from '../../apps/web/src/games/number-game/number-game-module.js';
import PlayPage from '../../apps/web/src/pages/PlayPage.svelte';
import { cellsFromRows as blockCellsFromRows } from '../../packages/block-game/src/test-support.js';
import { stubBlockBoardMetrics } from './block-game-board-metrics.js';
import {
  apiErrorResponse,
  installAudioStub,
  jsonResponse,
  stubFetch,
  type AudioStub,
  type FetchStub,
  type RecordedFetchRequest,
} from './boundary-stubs.js';

const SAVE_ID = '123e4567-e89b-12d3-a456-426614174000';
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

let openSaveHandler: () => Response | Promise<Response>;
let sendMoveHandler: () => Response | Promise<Response>;
let fetchStub: FetchStub;
let audio: AudioStub;

function moveRequests(): readonly RecordedFetchRequest[] {
  return fetchStub.requests.filter(
    (request) => request.method === 'POST' && request.pathname.endsWith('/moves'),
  );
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
  openSaveHandler = () => jsonResponse(OPENED_SAVE);
  sendMoveHandler = () => jsonResponse({ gameOver: false });
  fetchStub = stubFetch((request) => {
    if (request.method === 'POST' && request.pathname.endsWith('/open')) {
      return openSaveHandler();
    }
    if (request.method === 'POST' && request.pathname.endsWith('/moves')) {
      return sendMoveHandler();
    }
    throw new Error(`Unexpected request: ${request.method} ${request.url}`);
  });
  audio = installAudioStub();
  Object.defineProperty(HTMLElement.prototype, 'setPointerCapture', {
    configurable: true,
    value: () => undefined,
  });
});

afterEach(() => {
  audio.reset();
  cleanup();
  vi.unstubAllGlobals();
});

async function expectNewestOpenToSurvive(openButton: HTMLElement): Promise<void> {
  const staleOpen = deferred<Response>();
  const newestOpen = deferred<Response>();
  let openCalls = 0;
  openSaveHandler = () => {
    openCalls += 1;
    return openCalls === 1 ? staleOpen.promise : newestOpen.promise;
  };

  openButton.click();
  openButton.click();

  newestOpen.resolve(jsonResponse({ ...OPENED_SAVE, playerId: 'Newest', moveCount: 5 }));
  await screen.findByText('Number Game, slot 2, played by Newest');
  staleOpen.resolve(jsonResponse({ ...OPENED_SAVE, playerId: 'Stale', moveCount: 0 }));
  await vi.waitFor(() => {
    expect(screen.queryByText('Number Game, slot 2, played by Stale')).toBeNull();
  });

  fetchStub.clear();
  let moveCalls = 0;
  sendMoveHandler = () => {
    moveCalls += 1;
    if (moveCalls === 1) {
      throw new TypeError('offline');
    }
    return jsonResponse({ gameOver: false });
  };
  vi.useFakeTimers();
  try {
    await startARefusedMove();
    await vi.advanceTimersByTimeAsync(0);
    expect(moveRequests()).toHaveLength(1);

    cleanup();
    expect(moveRequests()).toHaveLength(2);
    expect(moveRequests().at(-1)?.body).toMatchObject({ moveNumber: 5 });
  } finally {
    vi.useRealTimers();
  }
}

describe('pages/PlayPage.svelte', () => {
  it('pages_PlayPage_opens_the_save_and_passes_accepted_moves_to_the_queue', async () => {
    renderPlayPage();
    expect(await screen.findByText('Number Game, slot 2, played by Sam')).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 1: 1' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 2: 1' }));
    await vi.waitFor(() => {
      expect(moveRequests()).toHaveLength(1);
    });
    expect(moveRequests()[0]).toMatchObject({
      method: 'POST',
      pathname: `/api/games/number-game/slots/2/saves/${SAVE_ID}/moves`,
      body: {
        move: { type: 'match', firstIndex: 0, secondIndex: 1 },
        moveNumber: 0,
      },
    });
    expect(moveRequests()[0]?.headers['x-device-id']).toMatch(/^[0-9a-f]{32}$/);
  });

  it('pages_PlayPage_shows_the_game_over_notice_for_a_missing_save', async () => {
    openSaveHandler = () => apiErrorResponse(410, 'save-gone', 'The game ended');
    renderPlayPage();
    expect(await screen.findByRole('heading', { name: 'This game is over' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Save Slots' }).getAttribute('href')).toBe(
      '/games/number-game',
    );
    expect(screen.queryByRole('button', { name: /reload/i })).toBeNull();
  });

  it('pages_PlayPage_shows_the_retry_load_message_for_an_unreachable_server', async () => {
    openSaveHandler = () => {
      throw new TypeError('network down');
    };
    renderPlayPage();
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Could not load slot 2: Could not reach the game server. Check the network connection',
    );
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Save Slots' }).getAttribute('href')).toBe(
      '/games/number-game',
    );
  });

  it('pages_PlayPage_shows_the_save_gone_and_out_of_sync_notices', async () => {
    sendMoveHandler = () => apiErrorResponse(410, 'save-gone', 'The game ended');
    renderPlayPage();
    await screen.findByText('Number Game, slot 2, played by Sam');
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 1: 1' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 2: 1' }));
    expect(await screen.findByText(/ended or was replaced/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Save Slots' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /reload/i })).toBeNull();
    cleanup();

    sendMoveHandler = () => apiErrorResponse(422, 'move-refused', 'Move refused', 'not-a-pair');
    renderPlayPage();
    await screen.findByText('Number Game, slot 2, played by Sam');
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 1: 1' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 2: 1' }));
    expect(await screen.findByText(/did not accept the last move/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reload game' })).toBeTruthy();
  });

  it('pages_PlayPage_shows_the_opened_elsewhere_notice_when_saving_stops', async () => {
    sendMoveHandler = () => apiErrorResponse(409, 'opened-elsewhere', 'Opened elsewhere');
    renderPlayPage();
    await screen.findByText('Number Game, slot 2, played by Sam');
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 1: 1' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 2: 1' }));
    expect(await screen.findByText(/opened on another device/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Continue here' })).toBeTruthy();
  });

  it('pages_PlayPage_ignores_an_earlier_open_that_finishes_after_a_newer_reload_so_it_never_replaces_the_newest_request', async () => {
    renderPlayPage();
    await screen.findByText('Number Game, slot 2, played by Sam');
    sendMoveHandler = () => apiErrorResponse(422, 'move-refused', 'Move refused', 'not-a-pair');
    await startARefusedMove();
    const reload = await screen.findByRole('button', { name: 'Reload game' });
    await expectNewestOpenToSurvive(reload);
  });

  it('pages_PlayPage_ignores_an_earlier_open_that_finishes_after_a_newer_try_again_so_it_never_replaces_the_newest_request', async () => {
    openSaveHandler = () => {
      throw new TypeError('offline');
    };
    renderPlayPage();
    const tryAgain = await screen.findByRole('button', { name: 'Try again' });
    await expectNewestOpenToSurvive(tryAgain);
  });

  it('pages_PlayPage_keeps_the_game_over_panel_usable_after_a_retried_game_ending_move_receives_save_gone', async () => {
    openSaveHandler = () => jsonResponse(BLOCK_SAVE);
    let moveCalls = 0;
    sendMoveHandler = () => {
      moveCalls += 1;
      if (moveCalls === 1) {
        throw new TypeError('offline');
      }
      return apiErrorResponse(410, 'save-gone', 'The game ended');
    };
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
      expect(moveRequests()).toHaveLength(2);
      expect(moveRequests().at(-1)?.body).toMatchObject({ moveNumber: 0 });
    } finally {
      vi.useRealTimers();
    }
  });
});
