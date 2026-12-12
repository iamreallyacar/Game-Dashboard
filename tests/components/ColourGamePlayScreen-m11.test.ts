// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GAME_OVER_SOUND } from '../../apps/web/src/audio/clip-sounds.js';
import type { Sound } from '../../apps/web/src/audio/sound-player.js';
import ColourGamePlayScreen from '../../apps/web/src/games/colour-game/ColourGamePlayScreen.svelte';
import { COLOUR_GAME_SOUNDS } from '../../apps/web/src/games/colour-game/colour-game-sounds.js';
import { colourStateFromRows } from '../helpers/m10.js';

// M11 adds the big-pop and game-over sounds. This view keeps the M10 code compiling while the
// new names are missing, so every new assertion fails on the missing sound or words behavior.
const SOUNDS = COLOUR_GAME_SOUNDS as Readonly<Record<string, Sound>>;

const soundPlayerMock = vi.hoisted(() => {
  const state = { muted: false };
  return {
    state,
    play: vi.fn<(sound: unknown) => string | null>(() => null),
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

const BIG_GROUP_ROWS: readonly string[] = [
  'RRRRR.....',
  '..........',
  '..........',
  '..........',
  '..........',
  'BBBBB.....',
  '..........',
  '..........',
  '..........',
  '........GG',
];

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

const TWELVE_LEFT_ROWS: readonly string[] = [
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
];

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

function installSoundWords(): void {
  soundPlayerMock.play.mockImplementation((sound: unknown) => {
    if (soundPlayerMock.state.muted) {
      return null;
    }
    return sound === SOUNDS['bigPop'] || sound === SOUNDS['clearBonusPop'] ? '發' : null;
  });
}

beforeEach(() => {
  soundPlayerMock.state.muted = false;
  soundPlayerMock.play.mockReset();
  soundPlayerMock.play.mockReturnValue(null);
  soundPlayerMock.preload.mockReset();
  installSoundWords();
});

afterEach(() => {
  cleanup();
  window.matchMedia = originalMatchMedia;
});

describe('games/colour-game/ColourGamePlayScreen.svelte M11 sounds and words', () => {
  it('ColourGamePlayScreen_a_big_pop_plays_the_big_pop_and_shows_its_chinese_words_beside_the_points', async () => {
    renderScreen(BIG_GROUP_ROWS);
    await fireEvent.click(tile('Red filled circle, row 1 column 1'));
    await fireEvent.click(tile('Red filled circle, row 1 column 2'));

    expect(soundPlayerMock.play).toHaveBeenCalledWith(SOUNDS['bigPop']);
    expect(screen.getByText('+100', { exact: true })).toBeTruthy();
    expect(screen.getByText('發', { exact: true })).toBeTruthy();
    expect(screen.getByText('7', { exact: true })).toBeTruthy();
  });

  it('ColourGamePlayScreen_a_small_pop_plays_the_pop_sound_with_no_words', async () => {
    renderScreen(SELECTION_ROWS);
    await fireEvent.click(tile('Red filled circle, row 3 column 2'));
    await fireEvent.click(tile('Red filled circle, row 3 column 3'));

    expect(soundPlayerMock.play).toHaveBeenCalledWith(SOUNDS['pop']);
    expect(screen.queryByText('發', { exact: true })).toBeNull();
  });

  it('ColourGamePlayScreen_a_game_ending_clear_bonus_pop_plays_the_clear_bonus_pop_with_words_and_no_groan', async () => {
    renderScreen(FOUR_LEFT_ROWS, { score: 490 });
    await fireEvent.click(tile('Purple filled diamond, row 1 column 5'));
    await fireEvent.click(tile('Purple filled diamond, row 1 column 6'));

    expect(soundPlayerMock.play).toHaveBeenCalledWith(SOUNDS['clearBonusPop']);
    expect(soundPlayerMock.play).not.toHaveBeenCalledWith(SOUNDS['gameOver']);
    expect(soundPlayerMock.play).not.toHaveBeenCalledWith(SOUNDS['pop']);
    expect(screen.getByText('發', { exact: true })).toBeTruthy();
    expect(screen.getByText(/Clear bonus \+600/)).toBeTruthy();
  });

  it('ColourGamePlayScreen_a_game_ending_pop_without_a_clear_bonus_plays_the_groan_alone_with_no_words', async () => {
    renderScreen(TWELVE_LEFT_ROWS, { score: 890 });
    await fireEvent.click(tile('Purple filled diamond, row 1 column 1'));
    await fireEvent.click(tile('Purple filled diamond, row 1 column 2'));

    expect(soundPlayerMock.play).toHaveBeenCalledWith(SOUNDS['gameOver']);
    expect(soundPlayerMock.play).toHaveBeenCalledWith(GAME_OVER_SOUND);
    expect(soundPlayerMock.play).not.toHaveBeenCalledWith(SOUNDS['pop']);
    expect(soundPlayerMock.play).not.toHaveBeenCalledWith(SOUNDS['bigPop']);
    expect(screen.queryByText('發', { exact: true })).toBeNull();
    expect(screen.queryByText(/Clear bonus/)).toBeNull();
  });

  it('ColourGamePlayScreen_a_muted_big_pop_shows_no_words_and_the_next_big_pop_after_unmuting_shows_words_again', async () => {
    renderScreen(BIG_GROUP_ROWS);
    soundPlayerMock.state.muted = true;
    await fireEvent.click(tile('Red filled circle, row 1 column 1'));
    await fireEvent.click(tile('Red filled circle, row 1 column 2'));
    expect(screen.getByText('+100', { exact: true })).toBeTruthy();
    expect(screen.queryByText('發', { exact: true })).toBeNull();

    soundPlayerMock.state.muted = false;
    await fireEvent.click(tile('Blue filled triangle, row 10 column 1'));
    await fireEvent.click(tile('Blue filled triangle, row 10 column 2'));
    expect(screen.getAllByText('+100', { exact: true }).length).toBeGreaterThan(0);
    expect(screen.getByText('發', { exact: true })).toBeTruthy();
  });

  it('ColourGamePlayScreen_a_reduced_motion_game_ending_clear_bonus_keeps_the_highlight_points_bonus_and_words_visible', async () => {
    installReducedMotion();
    renderScreen(FOUR_LEFT_ROWS, { score: 490 });
    await fireEvent.click(tile('Purple filled diamond, row 1 column 5'));
    await fireEvent.click(tile('Purple filled diamond, row 1 column 6'));

    expect(document.querySelectorAll('.static-highlight')).toHaveLength(2);
    expect(screen.getByText('+10', { exact: true })).toBeTruthy();
    expect(screen.getByText(/Clear bonus \+600/)).toBeTruthy();
    expect(screen.getByText('發', { exact: true })).toBeTruthy();
    expect(document.querySelector('.pop-up')?.getAttribute('style')).toContain(
      '--cheer-duration: 2000ms',
    );
  });
});
