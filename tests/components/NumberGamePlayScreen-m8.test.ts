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

const RESHUFFLE_SOUND = new Map(Object.entries(NUMBER_GAME_SOUNDS)).get('reshuffle');
const NO_PAIR_ROWS_16 = ['1234567891', '234567....'];
const NO_PAIR_ROWS = ['1212121212', '3434343434'];

function state(cells: readonly (number | null)[], overrides: Partial<GameState> = {}): GameState {
  return {
    cells: cells as GameState['cells'],
    score: 0,
    stage: 1,
    difficulty: 'normal',
    addNumbersLeft: 5,
    hintsLeft: 3,
    reshuffleLeft: 1,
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

function boardLabels(): readonly string[] {
  return Array.from(document.querySelectorAll('.board button.cell')).map(
    (cell) => cell.getAttribute('aria-label') ?? '',
  );
}

function boardIndexes(): readonly number[] {
  return boardLabels()
    .map((label) => {
      const match = /^Row (\d+), column (\d+): \d$/.exec(label);
      if (match === null) {
        throw new Error(`Unexpected cell label: ${label}`);
      }
      return (Number(match[1]) - 1) * 10 + (Number(match[2]) - 1);
    })
    .sort((first, second) => first - second);
}

function boardDigits(): readonly number[] {
  return boardLabels()
    .map((label) => Number(label.slice(label.lastIndexOf(': ') + 2)))
    .sort((first, second) => first - second);
}

function reshuffleButton(): HTMLButtonElement {
  return screen.getByRole<HTMLButtonElement>('button', { name: /^Reshuffle \(\d left\)$/ });
}

function feedbackText(): string {
  const feedback = document.querySelector('.feedback.shown');
  return feedback?.textContent.trim() ?? '';
}

beforeEach(() => {
  soundPlayerMock.play.mockReset();
  soundPlayerMock.play.mockReturnValue('發');
  soundPlayerMock.preload.mockReset();
});

afterEach(cleanup);

describe('games/number-game/NumberGamePlayScreen.svelte Reshuffle', () => {
  it('NumberGamePlayScreen_applies_reshuffle_shows_the_rearranged_board_and_feedback_plays_its_sound_and_sends_the_move', async () => {
    const saveMove = renderScreen(
      state(cellsFromRows(NO_PAIR_ROWS_16), { score: 40, stage: 2, reshuffleLeft: 1 }),
    );
    expect(reshuffleButton().textContent).toBe('Reshuffle (1 left)');
    const digitsBeforeReshuffle = boardDigits();

    await fireEvent.click(reshuffleButton());

    expect(reshuffleButton().textContent).toBe('Reshuffle (0 left)');
    expect(reshuffleButton().disabled).toBe(true);
    expect(boardLabels()).toHaveLength(16);
    expect(boardIndexes()).toEqual(Array.from({ length: 16 }, (_, index) => index));
    expect(boardDigits()).toEqual(digitsBeforeReshuffle);
    expect(feedbackText()).not.toBe('');
    expect(document.querySelector('.cheer-words')).toBeNull();
    expect(saveMove).toHaveBeenCalledWith({ type: 'reshuffle' });
    expect(soundPlayerMock.play).toHaveBeenCalledWith(RESHUFFLE_SOUND);
  });

  it('NumberGamePlayScreen_sends_nothing_when_reshuffle_is_spent_and_keeps_the_board_unchanged', async () => {
    const saveMove = renderScreen(state(cellsFromRows(['3737......']), { reshuffleLeft: 0 }));
    const button = reshuffleButton();
    expect(button.textContent).toBe('Reshuffle (0 left)');
    expect(button.disabled).toBe(true);
    const labelsBefore = boardLabels();
    await fireEvent.click(button);
    expect(saveMove).not.toHaveBeenCalled();
    expect(boardLabels()).toEqual(labelsBefore);
  });

  it('NumberGamePlayScreen_a_muted_reshuffle_shows_its_feedback_and_no_cheer_words', async () => {
    soundPlayerMock.play.mockReturnValue(null);
    renderScreen(state(cellsFromRows(NO_PAIR_ROWS_16), { reshuffleLeft: 1 }));
    await fireEvent.click(reshuffleButton());
    expect(feedbackText()).not.toBe('');
    expect(document.querySelector('.cheer-words')).toBeNull();
    expect(boardLabels()).toHaveLength(16);
  });

  it('NumberGamePlayScreen_a_reshuffle_that_leaves_no_pair_with_add_numbers_spent_ends_the_game', async () => {
    const saveMove = renderScreen(
      state(cellsFromRows(['1234......']), { addNumbersLeft: 0, reshuffleLeft: 1 }),
    );
    await fireEvent.click(reshuffleButton());

    expect(screen.getByRole('heading', { name: 'Game over' })).toBeTruthy();
    expect(saveMove).toHaveBeenCalledTimes(1);
    expect(saveMove).toHaveBeenCalledWith({ type: 'reshuffle' }, { endsGame: true });
    expect(soundPlayerMock.play).toHaveBeenLastCalledWith(NUMBER_GAME_SOUNDS.gameOver);
    expect(soundPlayerMock.play).not.toHaveBeenCalledWith(RESHUFFLE_SOUND);
  });

  it('NumberGamePlayScreen_names_each_remaining_action_on_a_stuck_board', () => {
    renderScreen(state(cellsFromRows(NO_PAIR_ROWS), { addNumbersLeft: 2, reshuffleLeft: 1 }));
    expect(
      screen.getByText('No pairs can see each other. Press Add Numbers or Reshuffle.'),
    ).toBeTruthy();
    cleanup();

    renderScreen(state(cellsFromRows(NO_PAIR_ROWS), { addNumbersLeft: 0, reshuffleLeft: 1 }));
    expect(screen.getByText('No pairs can see each other. Press Reshuffle.')).toBeTruthy();
    cleanup();

    renderScreen(state(cellsFromRows(NO_PAIR_ROWS), { addNumbersLeft: 2, reshuffleLeft: 0 }));
    expect(screen.getByText('No pairs can see each other. Press Add Numbers.')).toBeTruthy();
  });

  it('NumberGamePlayScreen_ends_the_game_only_when_no_pair_remains_and_both_actions_are_spent', () => {
    renderScreen(state(cellsFromRows(NO_PAIR_ROWS), { addNumbersLeft: 0, reshuffleLeft: 0 }));
    const heading = screen.getByRole('heading', { name: 'Game over' });
    const panelText = heading.closest('section')?.textContent ?? '';
    expect(panelText).toContain('Add Numbers');
    expect(panelText).toContain('Reshuffle');
    cleanup();

    for (const overrides of [
      { addNumbersLeft: 2, reshuffleLeft: 1 },
      { addNumbersLeft: 0, reshuffleLeft: 1 },
      { addNumbersLeft: 2, reshuffleLeft: 0 },
    ]) {
      renderScreen(state(cellsFromRows(NO_PAIR_ROWS), overrides));
      expect(screen.queryByRole('heading', { name: 'Game over' })).toBeNull();
      cleanup();
    }
  });
});
