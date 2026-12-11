// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameState } from '@local/number-game';
import { MATCH_REFUSAL_MESSAGES } from '../../apps/web/src/games/number-game/match-refusal-messages.js';
import { NUMBER_GAME_SOUNDS } from '../../apps/web/src/games/number-game/number-game-sounds.js';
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

function state(cells: readonly (number | null)[], overrides: Partial<GameState> = {}): GameState {
  return {
    cells: cells as GameState['cells'],
    score: 0,
    stage: 1,
    difficulty: 'normal',
    addNumbersLeft: 5,
    hintsLeft: 3,
    reshuffleLeft: 0,
    randomState: 12345,
    ...overrides,
  };
}

function renderScreen(storedState: GameState) {
  const saveMove = vi.fn();
  render(NumberGamePlayScreen, {
    props: {
      storedState,
      saveMove,
      newGamePath: '/games/number-game',
      dashboardPath: '/',
    },
  });
  return saveMove;
}

beforeEach(() => {
  soundPlayerMock.play.mockReset();
  soundPlayerMock.play.mockReturnValue('發');
  soundPlayerMock.preload.mockReset();
});

afterEach(cleanup);

describe('games/number-game/NumberGamePlayScreen.svelte matches', () => {
  it('NumberGamePlayScreen_selects_and_deselects_a_number', async () => {
    renderScreen(state(cellsFromRows(['371.......'])));
    const cell = screen.getByRole('button', { name: 'Row 1, column 1: 3' });
    await fireEvent.click(cell);
    expect(cell.getAttribute('aria-pressed')).toBe('true');
    expect(soundPlayerMock.play).toHaveBeenCalledWith(NUMBER_GAME_SOUNDS.select);
    await fireEvent.click(cell);
    expect(cell.getAttribute('aria-pressed')).toBe('false');
  });

  it('NumberGamePlayScreen_clears_a_pair_with_points_and_cheer_words_and_sends_the_accepted_match', async () => {
    const saveMove = renderScreen(state(cellsFromRows(['11......1.'])));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 1: 1' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 2: 1' }));
    expect(screen.getByText('+10', { exact: true })).toBeTruthy();
    expect(screen.getByText('發', { exact: true })).toBeTruthy();
    expect(screen.getByText('10', { exact: true })).toBeTruthy();
    expect(saveMove).toHaveBeenCalledWith({ type: 'match', firstIndex: 0, secondIndex: 1 });
    expect(soundPlayerMock.play).toHaveBeenCalledWith(NUMBER_GAME_SOUNDS.matchShout);
  });

  it('NumberGamePlayScreen_refuses_a_wrong_pair_with_its_message_and_saves_nothing', async () => {
    const saveMove = renderScreen(state(cellsFromRows(['3.6.......'])));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 1: 3' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 3: 6' }));
    expect(screen.getByText(MATCH_REFUSAL_MESSAGES['not-a-pair'])).toBeTruthy();
    expect(saveMove).not.toHaveBeenCalled();
    expect(soundPlayerMock.play).toHaveBeenCalledWith(NUMBER_GAME_SOUNDS.wrongMatch);
    expect(
      screen.getByRole('button', { name: 'Row 1, column 1: 3' }).classList.contains('rejected'),
    ).toBe(true);
  });
});
