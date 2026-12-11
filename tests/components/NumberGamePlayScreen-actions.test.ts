// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameState } from '@local/number-game';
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

describe('games/number-game/NumberGamePlayScreen.svelte actions', () => {
  it('NumberGamePlayScreen_add_numbers_places_digits_and_sends_the_move', async () => {
    const saveMove = renderScreen(
      state(cellsFromRows(['1234567891', '2345678912']), { addNumbersLeft: 5 }),
    );
    await fireEvent.click(screen.getByRole('button', { name: /^Add Numbers \(5 left\)$/ }));
    expect(screen.getByRole('button', { name: /^Add Numbers \(4 left\)$/ })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Row \d+, column \d+: \d$/ })).toHaveLength(30);
    expect(saveMove).toHaveBeenCalledWith({ type: 'add-numbers' });
    expect(soundPlayerMock.play).toHaveBeenCalledWith(NUMBER_GAME_SOUNDS.addNumbers);
  });

  it('NumberGamePlayScreen_a_hint_highlights_a_pair_spends_one_hint_and_sends_the_move', async () => {
    const saveMove = renderScreen(state(cellsFromRows(['55........']), { hintsLeft: 3 }));
    await fireEvent.click(screen.getByRole('button', { name: /^Hint \(3 left\)$/ }));
    expect(screen.getByRole('button', { name: /^Hint \(2 left\)$/ })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Row 1, column \d: 5$/ })).toHaveLength(2);
    expect(saveMove).toHaveBeenCalledWith({ type: 'hint' });
    expect(soundPlayerMock.play).toHaveBeenCalledWith(NUMBER_GAME_SOUNDS.hint);
  });

  it('NumberGamePlayScreen_a_stage_clear_shows_its_message', async () => {
    const saveMove = renderScreen(state(cellsFromRows(['11........'])));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 1: 1' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 2: 1' }));
    expect(screen.getByText('Stage 1 cleared! On to the next board')).toBeTruthy();
    expect(document.querySelectorAll('.status-bar dd')[1]?.textContent).toBe('2');
    expect(saveMove).toHaveBeenCalledWith({ type: 'match', firstIndex: 0, secondIndex: 1 });
    expect(soundPlayerMock.play).toHaveBeenCalledWith(NUMBER_GAME_SOUNDS.stageClear);
  });

  it('NumberGamePlayScreen_game_over_shows_the_final_score_and_stage_and_plays_the_game_over_sound', async () => {
    renderScreen(
      state(cellsFromRows(['11........', '23........']), {
        addNumbersLeft: 0,
        score: 120,
        stage: 3,
      }),
    );
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 1: 1' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 2: 1' }));
    expect(screen.getByRole('heading', { name: 'Game over' })).toBeTruthy();
    expect(screen.getByText('Final score 180 on stage 3')).toBeTruthy();
    expect(soundPlayerMock.play).toHaveBeenLastCalledWith(NUMBER_GAME_SOUNDS.gameOver);
    expect(soundPlayerMock.play).not.toHaveBeenCalledWith(NUMBER_GAME_SOUNDS.matchShout);
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: 'Row 1, column 1: 2' }).disabled,
    ).toBe(true);
  });

  it('NumberGamePlayScreen_shows_the_add_numbers_suggestion_when_no_pair_is_left_and_uses_remain', () => {
    renderScreen(
      state(cellsFromRows(['1212121212', '3434343434']), { addNumbersLeft: 2, hintsLeft: 3 }),
    );
    expect(screen.getByText('No pairs can see each other. Press Add Numbers.')).toBeTruthy();
  });

  it('NumberGamePlayScreen_shows_no_cheer_words_while_sound_is_muted', async () => {
    soundPlayerMock.play.mockReturnValue(null);
    renderScreen(state(cellsFromRows(['11......1.'])));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 1: 1' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 2: 1' }));
    expect(screen.getByText('+10', { exact: true })).toBeTruthy();
    expect(document.querySelector('.cheer-words')).toBeNull();
  });
});
