import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BAD_SOUND, CHEER_SOUND } from '../../apps/web/src/audio/clip-sounds.js';
import { getSoundPlayer } from '../../apps/web/src/audio/sound-player.js';
import ColourGamePlayScreen from '../../apps/web/src/games/colour-game/ColourGamePlayScreen.svelte';
import { COLOUR_GAME_SOUNDS } from '../../apps/web/src/games/colour-game/colour-game-sounds.js';
import {
  colourCellsFromRows,
  colourStateFromRows,
  colourTileLabels,
} from '../helpers/game-fixtures.js';
import {
  expectSoundPlayed,
  hasPlayedSoundClip,
  installAudioStub,
  spokenWordsIn,
  type AudioStub,
} from './boundary-stubs.js';

const CHEER_WORDS = spokenWordsIn(CHEER_SOUND);
const CURSE_WORDS = spokenWordsIn(BAD_SOUND);

const SELECTION_ROWS: readonly string[] = [
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'BRRYRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
];

const TWO_GROUPS_ROWS: readonly string[] = [
  'GG.BB.....',
  '..........',
  '..........',
  '..........',
  '....Y.....',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
];

const FALL_ROWS: readonly string[] = [
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '.R........',
  '.B........',
  '.B........',
  'GRBGYRBGYR',
];

const FOUR_LEFT_ROWS: readonly string[] = [
  'RBGYPP....',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
];

const ZERO_LEFT_ROWS: readonly string[] = [
  'PP........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
];

const CLOSE_ONE_ROWS: readonly string[] = [
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  'RRB.......',
  'GYBRGYRGYR',
];

const CLOSED_ONE_ROWS: readonly string[] = [
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  'RR........',
  'GYRGYRGYR.',
];

const THREE_GROUP_ROWS: readonly string[] = [
  'BBBBRBGYRB',
  'GYRGGYRBGY',
  'RBGYRBGYRB',
  'GYRBGYRBGY',
  'RBGYRBGYRB',
  'RYRBGYRBGY',
  'GGGYRBGYRB',
  'RYRBGYRBGY',
  'RBGYRBGYRB',
  'GYRBGYRBGY',
];

const POPPED_ROWS: readonly string[] = [
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'B..YRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
];

let audio: AudioStub;

function renderScreen(rows: readonly string[], options: { readonly score?: number } = {}) {
  const saveMove = vi.fn();
  render(ColourGamePlayScreen, {
    props: {
      storedState: colourStateFromRows(rows, { score: options.score ?? 0 }),
      saveMove,
      newGamePath: '/games/colour-game',
      dashboardPath: '/',
    },
  });
  return saveMove;
}

function tile(name: string): HTMLElement {
  return screen.getByRole('button', { name });
}

beforeEach(() => {
  audio = installAudioStub();
});

function installReducedMotion(): void {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      matches: true,
      media: '(prefers-reduced-motion: reduce)',
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => true,
    })),
  );
}

afterEach(() => {
  audio.reset();
  cleanup();
  vi.unstubAllGlobals();
});

describe('games/colour-game/ColourGamePlayScreen.svelte selection', () => {
  it('ColourGamePlayScreen_highlights_a_group_and_previews_2_tiles_worth_10_points_without_saving', async () => {
    const saveMove = renderScreen(SELECTION_ROWS);
    await fireEvent.click(tile('Red filled circle, row 3 column 2'));
    expect(screen.getByText('2 tiles worth 10 points')).toBeTruthy();
    expect(saveMove).not.toHaveBeenCalled();
    await expectSoundPlayed(audio, COLOUR_GAME_SOUNDS.select);
  });

  it('ColourGamePlayScreen_pops_on_the_second_selection_updates_the_board_and_saves_the_pop', async () => {
    const saveMove = renderScreen(SELECTION_ROWS);
    await fireEvent.click(tile('Red filled circle, row 3 column 2'));
    await fireEvent.click(tile('Red filled circle, row 3 column 3'));
    expect(saveMove).toHaveBeenCalledWith({ type: 'pop', index: 22 });
    expect(screen.getByText('10', { exact: true })).toBeTruthy();
    expect(screen.getByText('98', { exact: true })).toBeTruthy();
    await expectSoundPlayed(audio, COLOUR_GAME_SOUNDS.pop);
    expect(document.querySelector('.cheer-words')).toBeNull();
    expect(document.querySelector('.curse-words')).toBeNull();
  });

  it('ColourGamePlayScreen_moves_the_highlight_clears_an_empty_cell_and_refuses_an_isolated_tile_with_a_floating_curse', async () => {
    const saveMove = renderScreen(TWO_GROUPS_ROWS);
    await fireEvent.click(tile('Green filled square, row 1 column 1'));
    expect(screen.getByText('2 tiles worth 10 points')).toBeTruthy();
    await fireEvent.click(tile('Blue filled triangle, row 1 column 4'));
    expect(screen.getByText('2 tiles worth 10 points')).toBeTruthy();
    await fireEvent.click(tile('Empty, row 1 column 3'));
    expect(screen.queryByText(/tiles worth/)).toBeNull();
    await fireEvent.click(tile('Yellow filled star, row 5 column 5'));
    expect(screen.queryByText(/tiles worth/)).toBeNull();
    await expectSoundPlayed(audio, COLOUR_GAME_SOUNDS.wrongMatch);
    const curse = document.querySelector('.curse-words');
    expect(CURSE_WORDS).toContain(curse?.textContent ?? '');
    expect(curse?.closest('.over-cell')?.getAttribute('style')).toMatch(/--row:\s*4/);
    expect(curse?.closest('.over-cell')?.getAttribute('style')).toMatch(/--column:\s*4/);
    expect(saveMove).not.toHaveBeenCalled();
  });

  it('ColourGamePlayScreen_plays_a_blessing_for_a_three_tile_pop_and_keeps_words_while_muted', async () => {
    renderScreen(THREE_GROUP_ROWS);
    await fireEvent.click(tile('Green filled square, row 7 column 2'));
    await fireEvent.click(tile('Green filled square, row 7 column 3'));
    await expectSoundPlayed(audio, COLOUR_GAME_SOUNDS.bigPop);
    expect(screen.getByText('+30', { exact: true })).toBeTruthy();
    expect(CHEER_WORDS).toContain(document.querySelector('.cheer-words')?.textContent ?? '');
    cleanup();

    audio.clear();
    getSoundPlayer().setMuted(true);
    renderScreen(THREE_GROUP_ROWS);
    await fireEvent.click(tile('Green filled square, row 7 column 2'));
    await fireEvent.click(tile('Green filled square, row 7 column 3'));
    expect(screen.getByText('+30', { exact: true })).toBeTruthy();
    expect(CHEER_WORDS).toContain(document.querySelector('.cheer-words')?.textContent ?? '');
    expect(audio.tones).toHaveLength(0);
    expect(audio.clips).toHaveLength(0);
  });

  it('ColourGamePlayScreen_plays_only_the_bad_sound_with_floating_curse_when_ten_or_more_tiles_remain_at_game_over', async () => {
    renderScreen([
      'PP........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..RBGY....',
      '..GYRB....',
      '..RBGY....',
      '..........',
      '..........',
    ]);
    await fireEvent.click(tile('Purple filled diamond, row 1 column 1'));
    audio.clear();
    await fireEvent.click(tile('Purple filled diamond, row 1 column 2'));
    await expectSoundPlayed(audio, COLOUR_GAME_SOUNDS.gameOver);
    expect(hasPlayedSoundClip(audio, COLOUR_GAME_SOUNDS.pop)).toBe(false);
    expect(hasPlayedSoundClip(audio, CHEER_SOUND)).toBe(false);
    expect(document.querySelector('.cheer-words')).toBeNull();
    expect(CURSE_WORDS).toContain(document.querySelector('.curse-words')?.textContent ?? '');
  });
});

describe('games/colour-game/ColourGamePlayScreen.svelte falling and game over', () => {
  it('ColourGamePlayScreen_falls_and_closes_the_board_after_a_pop', async () => {
    const saveMove = renderScreen(FALL_ROWS);
    await fireEvent.click(tile('Blue filled triangle, row 8 column 2'));
    await fireEvent.click(tile('Blue filled triangle, row 9 column 2'));
    expect(saveMove).toHaveBeenCalledWith({ type: 'pop', index: 81 });
    expect(screen.getByText('10', { exact: true })).toBeTruthy();
    expect(screen.getByText('11', { exact: true })).toBeTruthy();
    for (const name of [
      'Red filled circle, row 9 column 2',
      'Red filled circle, row 10 column 2',
    ]) {
      expect(tile(name)).toBeTruthy();
    }
  });

  it('ColourGamePlayScreen_adds_the_clear_bonus_and_saves_a_game_ending_pop', async () => {
    const saveMove = renderScreen(FOUR_LEFT_ROWS, { score: 490 });
    await fireEvent.click(tile('Purple filled diamond, row 1 column 5'));
    await fireEvent.click(tile('Purple filled diamond, row 1 column 6'));
    expect(saveMove).toHaveBeenCalledWith({ type: 'pop', index: 5 }, { endsGame: true });
    expect(screen.getByText('1100', { exact: true })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Game over' })).toBeTruthy();
    expect(screen.getByText(/4 tiles left/)).toBeTruthy();
    expect(screen.getByText(/clear bonus of 600/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'New Game' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Dashboard' })).toBeTruthy();
  });

  it('ColourGamePlayScreen_says_the_board_was_cleared_when_the_last_tile_pops', async () => {
    renderScreen(ZERO_LEFT_ROWS);
    await fireEvent.click(tile('Purple filled diamond, row 1 column 1'));
    await fireEvent.click(tile('Purple filled diamond, row 1 column 2'));
    expect(screen.getByText('1010', { exact: true })).toBeTruthy();
    expect(screen.getByText(/board cleared/i)).toBeTruthy();
    expect(screen.getByText(/clear bonus of 1000/)).toBeTruthy();
  });

  it('ColourGamePlayScreen_reopens_the_same_board_score_tiles_left_and_difficulty_after_a_pop', () => {
    renderScreen(POPPED_ROWS, { score: 10 });
    expect(screen.getByText('10', { exact: true })).toBeTruthy();
    expect(screen.getByText('98', { exact: true })).toBeTruthy();
    expect(screen.getByText('Normal', { exact: true })).toBeTruthy();
    expect(tile('Empty, row 3 column 2')).toBeTruthy();
  });

  it('ColourGamePlayScreen_closes_a_fully_empty_column_after_a_pop', async () => {
    const saveMove = renderScreen(CLOSE_ONE_ROWS);
    await fireEvent.click(tile('Blue filled triangle, row 9 column 3'));
    await fireEvent.click(tile('Blue filled triangle, row 10 column 3'));
    expect(saveMove).toHaveBeenCalledWith({ type: 'pop', index: 92 });
    const labels = screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'));
    expect(labels).toEqual(colourTileLabels(colourCellsFromRows(CLOSED_ONE_ROWS)));
    expect(screen.getByText('11', { exact: true })).toBeTruthy();
  });

  it('ColourGamePlayScreen_keeps_the_popped_tiles_highlighted_and_the_points_visible_under_reduced_motion', async () => {
    installReducedMotion();
    renderScreen(THREE_GROUP_ROWS);
    await fireEvent.click(tile('Green filled square, row 7 column 2'));
    await fireEvent.click(tile('Green filled square, row 7 column 3'));
    expect(document.querySelectorAll('.static-highlight')).toHaveLength(3);
    expect(screen.getByText('+30', { exact: true })).toBeTruthy();
    expect(screen.getByText('97', { exact: true })).toBeTruthy();
  });
});
