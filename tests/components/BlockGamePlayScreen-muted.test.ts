// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameState } from '@local/block-game';
import BlockGamePlayScreen from '../../apps/web/src/games/block-game/BlockGamePlayScreen.svelte';
import { cellsFromRows } from '../../packages/block-game/src/test-support.js';

const soundPlayerMock = vi.hoisted(() => {
  const state = { muted: false };
  return {
    state,
    play: vi.fn<(sound: unknown) => string | null>(() => (state.muted ? null : '發')),
    preload: vi.fn(),
  };
});

vi.mock('../../apps/web/src/audio/sound-player.js', () => ({
  getSoundPlayer: () => soundPlayerMock,
  toneSound: (tones: unknown) => ({ kind: 'tones', tones }),
  clipSound: (url: string, gain = 1) => ({ kind: 'clip', url, gain, spokenWords: null }),
  spokenClipSound: (url: string, spokenWords: string) => ({
    kind: 'clip',
    url,
    gain: 1,
    spokenWords,
  }),
  oneOfSound: (options: unknown) => ({ kind: 'one-of', options }),
  layeredSound: (layers: unknown) => ({ kind: 'layered', layers }),
}));

const EMPTY_ROWS = Array.from({ length: 10 }, () => '..........');

function state(rows: readonly string[], overrides: Partial<GameState> = {}): GameState {
  return {
    cells: cellsFromRows(rows),
    slots: ['single', 'single', 'square-2'],
    score: 0,
    streak: 0,
    linesCleared: 0,
    shapesPlaced: 0,
    randomState: 12345,
    ...overrides,
  };
}

function renderScreen(storedState: GameState): void {
  render(BlockGamePlayScreen, {
    props: {
      storedState,
      saveMove: vi.fn(),
      newGamePath: '/games/block-game',
      dashboardPath: '/',
    },
  });
}

function slotButton(slotNumber: number): HTMLElement {
  return screen.getByRole('button', { name: new RegExp(`^Slot ${String(slotNumber)}:`) });
}

async function placeSingleAt(slotNumber: number, row: number): Promise<void> {
  await fireEvent.click(slotButton(slotNumber));
  await fireEvent.click(screen.getByRole('button', { name: `Row ${String(row)}, column 1` }));
  await tick();
}

beforeEach(() => {
  soundPlayerMock.state.muted = false;
  soundPlayerMock.play.mockClear();
  soundPlayerMock.preload.mockClear();
  Object.defineProperty(HTMLElement.prototype, 'setPointerCapture', {
    configurable: true,
    value: () => undefined,
  });
});

afterEach(cleanup);

describe('games/block-game/BlockGamePlayScreen.svelte muted feedback (SYS-22)', () => {
  it('BlockGamePlayScreen_a_muted_line_clear_still_shows_its_points_and_no_cheer_words_and_the_next_clear_after_unmuting_shows_the_cheer_words_again', async () => {
    renderScreen(state(['.000000000', '.000000000', ...EMPTY_ROWS.slice(2)]));

    soundPlayerMock.state.muted = true;
    await placeSingleAt(1, 1);
    expect(screen.getAllByText('+11', { exact: true }).length).toBeGreaterThan(0);
    expect(screen.queryByText('發', { exact: true })).toBeNull();

    soundPlayerMock.state.muted = false;
    await placeSingleAt(2, 2);
    expect(screen.getAllByText('+21', { exact: true }).length).toBeGreaterThan(0);
    expect(screen.getByText('發', { exact: true })).toBeTruthy();
  });
});
