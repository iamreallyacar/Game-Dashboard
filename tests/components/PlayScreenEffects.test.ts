import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameState as BlockGameState } from '@local/block-game';
import type { GameState as NumberGameState } from '@local/number-game';
import BlockGamePlayScreen from '../../apps/web/src/games/block-game/BlockGamePlayScreen.svelte';
import ColourGamePlayScreen from '../../apps/web/src/games/colour-game/ColourGamePlayScreen.svelte';
import NumberGamePlayScreen from '../../apps/web/src/games/number-game/NumberGamePlayScreen.svelte';
import { cellsFromRows as blockCellsFromRows } from '../../packages/block-game/src/test-support.js';
import { colourStateFromRows } from '../helpers/game-fixtures.js';
import { stubBlockBoardMetrics } from './block-game-board-metrics.js';
import { installAudioStub, type AudioStub } from './boundary-stubs.js';

type ChangeListener = (event: MediaQueryListEvent) => void;

interface MatchMediaStub {
  readonly listeners: Set<ChangeListener>;
  setMatches(nextMatches: boolean): void;
}

function installMatchMediaStub(initialMatches: boolean): MatchMediaStub {
  let matches = initialMatches;
  const listeners = new Set<ChangeListener>();
  const list = {
    get matches() {
      return matches;
    },
    media: '(prefers-reduced-motion: reduce)',
    onchange: null,
    addEventListener: vi.fn((type: string, listener: ChangeListener) => {
      if (type === 'change') {
        listeners.add(listener);
      }
    }),
    removeEventListener: vi.fn((type: string, listener: ChangeListener) => {
      if (type === 'change') {
        listeners.delete(listener);
      }
    }),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  } as unknown as MediaQueryList;
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => list),
  );
  return {
    listeners,
    setMatches(nextMatches: boolean) {
      matches = nextMatches;
      for (const listener of [...listeners]) {
        listener({ matches: nextMatches } as MediaQueryListEvent);
      }
    },
  };
}

let audio: AudioStub;
let media: MatchMediaStub;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  stubBlockBoardMetrics();
  audio = installAudioStub();
  media = installMatchMediaStub(false);
});

afterEach(() => {
  cleanup();
  audio.reset();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('play-screen effects lifecycle', () => {
  it('play-screen_effects_disposes_pending_timers_and_reduced_motion_listener_on_unmount_across_all_games', async () => {
    const numberState: NumberGameState = {
      cells: [3, 6, null, null, null, null, null, null, null, null],
      score: 0,
      stage: 1,
      difficulty: 'normal',
      addNumbersLeft: 5,
      hintsLeft: 3,
      reshuffleLeft: 1,
      randomState: 12345,
    };
    const numberRender = render(NumberGamePlayScreen, {
      props: {
        storedState: numberState,
        saveMove: vi.fn(),
        newGamePath: '/games/number-game',
        dashboardPath: '/',
      },
    });
    expect(media.listeners.size).toBe(1);
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 1: 3' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 2: 6' }));
    vi.advanceTimersByTime(0);
    expect(vi.getTimerCount()).toBe(3);
    numberRender.unmount();
    expect(vi.getTimerCount()).toBe(0);
    expect(media.listeners.size).toBe(0);

    const blockState: BlockGameState = {
      cells: blockCellsFromRows(Array.from({ length: 10 }, () => '..........')),
      slots: [null, 'single', 'single'],
      score: 0,
      streak: 0,
      linesCleared: 0,
      shapesPlaced: 1,
      randomState: 12345,
    };
    const blockRender = render(BlockGamePlayScreen, {
      props: {
        storedState: blockState,
        saveMove: vi.fn(),
        newGamePath: '/games/block-game',
        dashboardPath: '/',
      },
    });
    expect(media.listeners.size).toBe(1);
    await fireEvent.click(screen.getByRole('button', { name: 'Slot 1: empty' }));
    vi.advanceTimersByTime(0);
    expect(vi.getTimerCount()).toBe(3);
    blockRender.unmount();
    expect(vi.getTimerCount()).toBe(0);
    expect(media.listeners.size).toBe(0);

    const colourState = colourStateFromRows([
      'R.BB......',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
    ]);
    const colourRender = render(ColourGamePlayScreen, {
      props: {
        storedState: colourState,
        saveMove: vi.fn(),
        newGamePath: '/games/colour-game',
        dashboardPath: '/',
      },
    });
    expect(media.listeners.size).toBe(1);
    await fireEvent.click(screen.getByRole('button', { name: /Red.*row 1 column 1/ }));
    vi.advanceTimersByTime(0);
    expect(vi.getTimerCount()).toBe(3);
    colourRender.unmount();
    expect(vi.getTimerCount()).toBe(0);
    expect(media.listeners.size).toBe(0);
  });

  it('play-screen_effects_updates_reduced_motion_rendering_when_the_device_preference_changes_mid_game', async () => {
    const numberState: NumberGameState = {
      cells: [3, 7, 4, 6, null, null, null, null, null, null],
      score: 0,
      stage: 1,
      difficulty: 'normal',
      addNumbersLeft: 5,
      hintsLeft: 3,
      reshuffleLeft: 1,
      randomState: 12345,
    };
    const { container } = render(NumberGamePlayScreen, {
      props: {
        storedState: numberState,
        saveMove: vi.fn(),
        newGamePath: '/games/number-game',
        dashboardPath: '/',
      },
    });

    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 1: 3' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 2: 7' }));
    expect(container.querySelectorAll('.over-cell.burst').length).toBeGreaterThan(0);
    expect(container.querySelectorAll('.over-cell.static-highlight').length).toBe(0);

    media.setMatches(true);
    await tick();
    expect(container.querySelectorAll('.over-cell.static-highlight').length).toBeGreaterThan(0);
    expect(container.querySelectorAll('.over-cell.burst').length).toBe(0);
  });
});
