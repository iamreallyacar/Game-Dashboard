// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameState } from '@local/block-game';
import BlockGamePlayScreen from '../../apps/web/src/games/block-game/BlockGamePlayScreen.svelte';
import { cellsFromRows } from '../../packages/block-game/src/test-support.js';
import { stubBlockBoardMetrics } from './block-game-board-metrics.js';

const soundPlayerMock = vi.hoisted(() => ({
  play: vi.fn<(sound: unknown) => string | null>(() => '發'),
  preload: vi.fn(),
}));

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

// eslint-disable-next-line @typescript-eslint/unbound-method
const originalMatchMedia = window.matchMedia;

function installReducedMotion(): void {
  window.matchMedia = vi.fn(() => ({
    matches: true,
    media: '(prefers-reduced-motion: reduce)',
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => true,
  }));
}

function state(rows: readonly string[], overrides: Partial<GameState> = {}): GameState {
  return {
    cells: cellsFromRows(rows),
    slots: ['single', 'single', 'single'],
    score: 0,
    streak: 0,
    linesCleared: 0,
    shapesPlaced: 0,
    randomState: 12345,
    ...overrides,
  };
}

function renderScreen(storedState: GameState): HTMLElement {
  const { container } = render(BlockGamePlayScreen, {
    props: {
      storedState,
      saveMove: vi.fn(),
      newGamePath: '/games/block-game',
      dashboardPath: '/',
    },
  });
  return container;
}

function firstSlot(): Element {
  const slot = document.querySelector('li.slot');
  if (slot === null) {
    throw new Error('The play screen must show a shape slot');
  }
  return slot;
}

async function dragToTopLeft(): Promise<void> {
  await fireEvent.pointerDown(firstSlot(), {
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
  installReducedMotion();
  soundPlayerMock.play.mockReset();
  soundPlayerMock.play.mockReturnValue('發');
  soundPlayerMock.preload.mockReset();
  Object.defineProperty(HTMLElement.prototype, 'setPointerCapture', {
    configurable: true,
    value: () => undefined,
  });
});

afterEach(() => {
  cleanup();
  window.matchMedia = originalMatchMedia;
});

describe('games/block-game/BlockGamePlayScreen.svelte reduced motion', () => {
  it('BlockGamePlayScreen_passes_the_device_reduced_motion_preference_to_cleared_cells', async () => {
    const container = renderScreen(
      state([
        '.000000000',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
      ]),
    );
    await dragToTopLeft();
    expect(container.querySelectorAll('.static-highlight')).toHaveLength(10);
    expect(container.querySelectorAll('.flash')).toHaveLength(0);
    expect(screen.getByText('+11', { exact: true })).toBeTruthy();
    expect(screen.getByText('發', { exact: true })).toBeTruthy();
  });

  it('BlockGamePlayScreen_passes_the_device_reduced_motion_preference_to_the_returned_slot', async () => {
    renderScreen(
      state([
        '0.........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
      ]),
    );
    await dragToTopLeft();
    const slot = screen.getByRole('button', { name: /^Slot 1:/ });
    expect(slot.classList.contains('returned')).toBe(true);
    expect(slot.classList.contains('static-error')).toBe(true);
    expect(screen.getByText('That shape does not fit there')).toBeTruthy();
    expect(screen.getByRole('img', { name: /^Board, 10 by 10/ })).toBeTruthy();
  });
});
