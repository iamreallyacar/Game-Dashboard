// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameState } from '@local/number-game';
import NumberGamePlayScreen from '../../apps/web/src/games/number-game/NumberGamePlayScreen.svelte';
import { cellsFromRows } from '../../packages/number-game/src/test-support.js';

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

function state(cells: readonly (number | null)[]): GameState {
  return {
    cells: cells as GameState['cells'],
    score: 0,
    stage: 1,
    difficulty: 'normal',
    addNumbersLeft: 5,
    hintsLeft: 3,
    reshuffleLeft: 0,
    randomState: 12345,
  };
}

function renderScreen(storedState: GameState): void {
  render(NumberGamePlayScreen, {
    props: {
      storedState,
      saveMove: vi.fn(),
      newGamePath: '/games/number-game',
      dashboardPath: '/',
    },
  });
}

async function clearPair(firstColumn: number, secondColumn: number, digit: number): Promise<void> {
  await fireEvent.click(
    screen.getByRole('button', {
      name: `Row 1, column ${String(firstColumn)}: ${String(digit)}`,
    }),
  );
  await fireEvent.click(
    screen.getByRole('button', {
      name: `Row 1, column ${String(secondColumn)}: ${String(digit)}`,
    }),
  );
}

beforeEach(() => {
  soundPlayerMock.state.muted = false;
  soundPlayerMock.play.mockClear();
  soundPlayerMock.preload.mockClear();
});

afterEach(cleanup);

describe('games/number-game/NumberGamePlayScreen.svelte muted feedback (SYS-16)', () => {
  it('NumberGamePlayScreen_a_muted_pair_clear_still_shows_its_points_and_no_cheer_words_and_the_next_clear_after_unmuting_shows_the_cheer_words_again', async () => {
    renderScreen(state(cellsFromRows(['11......22'])));

    soundPlayerMock.state.muted = true;
    await clearPair(1, 2, 1);
    expect(screen.getAllByText('+10', { exact: true }).length).toBeGreaterThan(0);
    expect(screen.queryByText('發', { exact: true })).toBeNull();

    soundPlayerMock.state.muted = false;
    await clearPair(9, 10, 2);
    expect(screen.getAllByText('+10', { exact: true }).length).toBeGreaterThan(0);
    expect(screen.getByText('發', { exact: true })).toBeTruthy();
  });
});
