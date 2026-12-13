import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameState } from '@local/number-game';
import { BAD_SOUND, CHEER_SOUND } from '../../apps/web/src/audio/clip-sounds.js';
import { getSoundPlayer } from '../../apps/web/src/audio/sound-player.js';
import { NUMBER_GAME_SOUNDS } from '../../apps/web/src/games/number-game/number-game-sounds.js';
import { MATCH_REFUSAL_MESSAGES } from '../../apps/web/src/games/number-game/number-game-ui.js';
import NumberGamePlayScreen from '../../apps/web/src/games/number-game/NumberGamePlayScreen.svelte';
import { cellsFromRows } from '../../packages/number-game/src/test-support.js';
import {
  expectSoundPlayed,
  hasPlayedSoundClip,
  hasPlayedSoundTones,
  installAudioStub,
  spokenWordsIn,
  type AudioStub,
} from './boundary-stubs.js';

const NO_PAIR_ROWS_16 = ['1234567891', '234567....'];
const NO_PAIR_ROWS = ['1212121212', '3434343434'];
const CHEER_WORDS = spokenWordsIn(CHEER_SOUND);
const CURSE_WORDS = spokenWordsIn(BAD_SOUND);

let audio: AudioStub;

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
  const saveMove = vi.fn<(move: unknown, options?: { readonly endsGame?: boolean }) => void>();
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
  audio = installAudioStub();
});

afterEach(() => {
  audio.reset();
  cleanup();
  vi.unstubAllGlobals();
});

describe('games/number-game/NumberGamePlayScreen.svelte matches', () => {
  it('NumberGamePlayScreen_selects_and_deselects_a_number', async () => {
    renderScreen(state(cellsFromRows(['371.......'])));
    const cell = screen.getByRole('button', { name: 'Row 1, column 1: 3' });
    await fireEvent.click(cell);
    expect(cell.getAttribute('aria-pressed')).toBe('true');
    await expectSoundPlayed(audio, NUMBER_GAME_SOUNDS.select);
    await fireEvent.click(cell);
    expect(cell.getAttribute('aria-pressed')).toBe('false');
  });

  it('NumberGamePlayScreen_clears_a_pair_with_points_and_cheer_words_and_sends_the_accepted_match', async () => {
    const saveMove = renderScreen(state(cellsFromRows(['11......1.'])));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 1: 1' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 2: 1' }));
    expect(screen.getByText('+10', { exact: true })).toBeTruthy();
    const cheerWords = document.querySelector('.cheer-words')?.textContent ?? '';
    expect(CHEER_WORDS).toContain(cheerWords);
    expect(screen.getByText('10', { exact: true })).toBeTruthy();
    expect(saveMove).toHaveBeenCalledWith({ type: 'match', firstIndex: 0, secondIndex: 1 });
    await expectSoundPlayed(audio, NUMBER_GAME_SOUNDS.matchShout);
  });

  it('NumberGamePlayScreen_refuses_a_wrong_pair_with_its_message_and_floating_curse_and_saves_nothing', async () => {
    const saveMove = renderScreen(state(cellsFromRows(['3.6.......'])));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 1: 3' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 3: 6' }));
    expect(screen.getByText(MATCH_REFUSAL_MESSAGES['not-a-pair'])).toBeTruthy();
    expect(saveMove).not.toHaveBeenCalled();
    await expectSoundPlayed(audio, NUMBER_GAME_SOUNDS.wrongMatch);
    const curse = document.querySelector('.curse-words');
    expect(CURSE_WORDS).toContain(curse?.textContent ?? '');
    expect(curse?.closest('.over-cell')?.getAttribute('style')).toMatch(/--row:\s*0/);
    expect(curse?.closest('.over-cell')?.getAttribute('style')).toMatch(/--column:\s*2/);
    expect(
      screen.getByRole('button', { name: 'Row 1, column 1: 3' }).classList.contains('rejected'),
    ).toBe(true);
  });
});

describe('games/number-game/NumberGamePlayScreen.svelte actions', () => {
  it('NumberGamePlayScreen_add_numbers_places_digits_and_sends_the_move', async () => {
    const saveMove = renderScreen(
      state(cellsFromRows(['1234567891', '2345678912']), { addNumbersLeft: 5 }),
    );
    await fireEvent.click(screen.getByRole('button', { name: /^Add Numbers \(5 left\)$/ }));
    expect(screen.getByRole('button', { name: /^Add Numbers \(4 left\)$/ })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Row \d+, column \d+: \d$/ })).toHaveLength(30);
    expect(saveMove).toHaveBeenCalledWith({ type: 'add-numbers' });
    await expectSoundPlayed(audio, NUMBER_GAME_SOUNDS.addNumbers);
  });

  it('NumberGamePlayScreen_a_hint_highlights_a_pair_spends_one_hint_and_sends_the_move', async () => {
    const saveMove = renderScreen(state(cellsFromRows(['55........']), { hintsLeft: 3 }));
    await fireEvent.click(screen.getByRole('button', { name: /^Hint \(3 left\)$/ }));
    expect(screen.getByRole('button', { name: /^Hint \(2 left\)$/ })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Row 1, column \d: 5$/ })).toHaveLength(2);
    expect(saveMove).toHaveBeenCalledWith({ type: 'hint' });
    await expectSoundPlayed(audio, NUMBER_GAME_SOUNDS.hint);
  });

  it('NumberGamePlayScreen_a_stage_clear_shows_its_message', async () => {
    const saveMove = renderScreen(state(cellsFromRows(['11........'])));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 1: 1' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 2: 1' }));
    expect(screen.getByText('Stage 1 cleared! On to the next board')).toBeTruthy();
    expect(document.querySelectorAll('.status-bar dd')[1]?.textContent).toBe('2');
    expect(saveMove).toHaveBeenCalledWith({ type: 'match', firstIndex: 0, secondIndex: 1 });
    await expectSoundPlayed(audio, NUMBER_GAME_SOUNDS.stageClear);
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
    await expectSoundPlayed(audio, NUMBER_GAME_SOUNDS.gameOver);
    expect(hasPlayedSoundClip(audio, NUMBER_GAME_SOUNDS.matchShout)).toBe(false);
    expect(document.querySelector('.cheer-words')).toBeNull();
    expect(CURSE_WORDS).toContain(document.querySelector('.curse-words')?.textContent ?? '');
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: 'Row 1, column 1: 2' }).disabled,
    ).toBe(true);
  });

  it('NumberGamePlayScreen_passes_the_move_that_ends_the_game_to_saveMove_with_endsGame_true', async () => {
    const saveMove = renderScreen(
      state(cellsFromRows(['11........', '23........']), {
        addNumbersLeft: 0,
        score: 120,
        stage: 3,
      }),
    );
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 1: 1' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 2: 1' }));
    expect(screen.getByRole('heading', { name: 'Game over' })).toBeTruthy();
    expect(saveMove).toHaveBeenCalledWith(
      { type: 'match', firstIndex: 0, secondIndex: 1 },
      { endsGame: true },
    );
  });

  it('NumberGamePlayScreen_shows_the_add_numbers_suggestion_when_no_pair_is_left_and_uses_remain', () => {
    renderScreen(state(cellsFromRows(NO_PAIR_ROWS), { addNumbersLeft: 2, hintsLeft: 3 }));
    expect(screen.getByText('No pairs can see each other. Press Add Numbers.')).toBeTruthy();
  });

  it('NumberGamePlayScreen_keeps_floating_blessing_and_curse_words_while_sound_is_muted', async () => {
    getSoundPlayer().setMuted(true);
    renderScreen(state(cellsFromRows(['11.3.6..1.'])));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 1: 1' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 2: 1' }));
    expect(screen.getByText('+10', { exact: true })).toBeTruthy();
    expect(CHEER_WORDS).toContain(document.querySelector('.cheer-words')?.textContent ?? '');
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 4: 3' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 6: 6' }));
    expect(CURSE_WORDS).toContain(document.querySelector('.curse-words')?.textContent ?? '');
    expect(audio.tones).toHaveLength(0);
    expect(audio.clips).toHaveLength(0);
    cleanup();

    renderScreen(
      state(cellsFromRows(['11........', '23........']), {
        addNumbersLeft: 0,
        reshuffleLeft: 0,
      }),
    );
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 1: 1' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 2: 1' }));
    expect(screen.getByRole('heading', { name: 'Game over' })).toBeTruthy();
    expect(document.querySelector('.cheer-words')).toBeNull();
    expect(CURSE_WORDS).toContain(document.querySelector('.curse-words')?.textContent ?? '');
    expect(audio.tones).toHaveLength(0);
    expect(audio.clips).toHaveLength(0);
  });
});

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
    await expectSoundPlayed(audio, NUMBER_GAME_SOUNDS.reshuffle);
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
    getSoundPlayer().setMuted(true);
    renderScreen(state(cellsFromRows(NO_PAIR_ROWS_16), { reshuffleLeft: 1 }));
    await fireEvent.click(reshuffleButton());
    expect(feedbackText()).not.toBe('');
    expect(document.querySelector('.cheer-words')).toBeNull();
    expect(boardLabels()).toHaveLength(16);
    expect(audio.tones).toHaveLength(0);
    expect(audio.clips).toHaveLength(0);
  });

  it('NumberGamePlayScreen_a_reshuffle_that_leaves_no_pair_with_add_numbers_spent_ends_the_game', async () => {
    const saveMove = renderScreen(
      state(cellsFromRows(['1234......']), { addNumbersLeft: 0, reshuffleLeft: 1 }),
    );
    await fireEvent.click(reshuffleButton());

    expect(screen.getByRole('heading', { name: 'Game over' })).toBeTruthy();
    expect(saveMove).toHaveBeenCalledTimes(1);
    expect(saveMove).toHaveBeenCalledWith({ type: 'reshuffle' }, { endsGame: true });
    await expectSoundPlayed(audio, NUMBER_GAME_SOUNDS.gameOver);
    expect(hasPlayedSoundTones(audio, NUMBER_GAME_SOUNDS.reshuffle)).toBe(false);
    expect(CURSE_WORDS).toContain(document.querySelector('.curse-words')?.textContent ?? '');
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
