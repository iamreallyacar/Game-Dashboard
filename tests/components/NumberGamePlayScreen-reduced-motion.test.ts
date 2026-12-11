// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameState } from '@local/number-game';
import NumberGamePlayScreen from '../../apps/web/src/games/number-game/NumberGamePlayScreen.svelte';
import { cellsFromRows } from '../../packages/number-game/src/test-support.js';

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

const STATE: GameState = {
  cells: cellsFromRows(['11........']),
  score: 0,
  stage: 1,
  difficulty: 'normal',
  addNumbersLeft: 5,
  hintsLeft: 3,
  reshuffleLeft: 0,
  randomState: 12345,
};

interface MatchMediaSetup {
  change(matches: boolean): void;
}

// jsdom may leave matchMedia undefined, so the tests replace it and restore the stored value.
// eslint-disable-next-line @typescript-eslint/unbound-method
const originalMatchMedia = window.matchMedia;

function installReducedMotion(): MatchMediaSetup {
  let matches = true;
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  const list = {
    get matches() {
      return matches;
    },
    media: '(prefers-reduced-motion: reduce)',
    onchange: null,
    addEventListener: (type: string, listener: (event: MediaQueryListEvent) => void) => {
      if (type === 'change') {
        listeners.add(listener);
      }
    },
    removeEventListener: (type: string, listener: (event: MediaQueryListEvent) => void) => {
      if (type === 'change') {
        listeners.delete(listener);
      }
    },
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => true,
  } as unknown as MediaQueryList;
  window.matchMedia = vi.fn(() => list);
  return {
    change(nextMatches: boolean) {
      matches = nextMatches;
      for (const listener of [...listeners]) {
        listener({ matches: nextMatches } as MediaQueryListEvent);
      }
    },
  };
}

function requiredCell(selector: string): Element {
  const element = document.querySelector(selector);
  if (element === null) {
    throw new Error(`Missing board cell ${selector}`);
  }
  return element;
}

beforeEach(() => {
  soundPlayerMock.play.mockReset();
  soundPlayerMock.play.mockReturnValue('發');
  soundPlayerMock.preload.mockReset();
});

afterEach(() => {
  cleanup();
  window.matchMedia = originalMatchMedia;
});

describe('games/number-game/NumberGamePlayScreen.svelte reduced motion', () => {
  it('NumberGamePlayScreen_passes_the_current_device_reduced_motion_preference_to_the_cleared_pair_highlight', async () => {
    installReducedMotion();
    render(NumberGamePlayScreen, {
      props: {
        storedState: STATE,
        saveMove: vi.fn(),
        newGamePath: '/games/number-game',
        dashboardPath: '/',
      },
    });
    await fireEvent.click(requiredCell('[aria-label="Row 1, column 1: 1"]'));
    await fireEvent.click(requiredCell('[aria-label="Row 1, column 2: 1"]'));
    expect(document.querySelectorAll('.static-highlight')).toHaveLength(2);
    expect(document.querySelectorAll('.over-cell.burst')).toHaveLength(0);
  });
});
