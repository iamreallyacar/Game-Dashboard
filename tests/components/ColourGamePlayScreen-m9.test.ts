// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ColourId, GameState } from '@local/colour-game';
import ColourGamePlayScreen from '../../apps/web/src/games/colour-game/ColourGamePlayScreen.svelte';

const soundPlayerMock = vi.hoisted(() => ({
  play: vi.fn<(sound: unknown) => string | null>(() => null),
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

const PRESET: readonly ColourId[] = ['red', 'blue', 'green', 'yellow'];

function colourState(overrides: Partial<GameState> = {}): GameState {
  return {
    cells: Array.from({ length: 100 }, (_, index) => PRESET[index % PRESET.length] ?? 'red'),
    score: 1450,
    tilesLeft: 100,
    difficulty: 'normal',
    randomState: 12345,
    ...overrides,
  };
}

function renderScreen(storedState: GameState) {
  const saveMove = vi.fn();
  render(ColourGamePlayScreen, {
    props: {
      storedState,
      saveMove,
      newGamePath: '/games/colour-game',
      dashboardPath: '/',
    },
  });
  return saveMove;
}

afterEach(cleanup);

describe('games/colour-game/ColourGamePlayScreen.svelte', () => {
  it('ColourGamePlayScreen_reads_a_saved_state_and_shows_its_score_tiles_left_difficulty_board_and_legend', () => {
    renderScreen(colourState({ difficulty: 'hard' }));
    expect(screen.getByText('Score')).toBeTruthy();
    expect(screen.getByText('1450')).toBeTruthy();
    expect(screen.getByText('Tiles left')).toBeTruthy();
    expect(screen.getByText('100')).toBeTruthy();
    expect(screen.getByText('Difficulty')).toBeTruthy();
    expect(screen.getByText('Hard')).toBeTruthy();
    expect(screen.getAllByRole('button')).toHaveLength(100);
    expect(screen.getAllByRole('listitem')).toHaveLength(5);
  });

  it('ColourGamePlayScreen_offers_no_undo_shuffle_helper_or_move_control_and_saves_nothing_on_a_tile_click', async () => {
    const saveMove = renderScreen(colourState());
    for (const name of [/undo/i, /shuffle/i, /helper/i, /hint/i, /add numbers/i, /pop/i]) {
      expect(screen.queryByRole('button', { name })).toBeNull();
    }
    await fireEvent.click(
      screen.getByRole('button', { name: 'Red filled circle, row 1 column 1' }),
    );
    expect(saveMove).not.toHaveBeenCalled();
  });
});
