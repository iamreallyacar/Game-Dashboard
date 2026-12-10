// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameState } from '@local/block-game';
import {
  BLOCK_GAME_SOUNDS,
  lineClearSound,
} from '../../apps/web/src/games/block-game/block-game-sounds.js';
import BlockGamePlayScreen from '../../apps/web/src/games/block-game/BlockGamePlayScreen.svelte';
import { cellsFromRows } from '../../packages/block-game/src/test-support.js';
import { stubBlockBoardMetrics } from './block-game-board-metrics.js';

const INVERTED_CHECKERBOARD_ROWS = Array.from({ length: 10 }, (_, row) =>
  row % 2 === 0 ? '.0.0.0.0.0' : '0.0.0.0.0.',
);
const EMPTY_ROWS = Array.from({ length: 10 }, () => '..........');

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

function state(rows: readonly string[], overrides: Partial<GameState> = {}): GameState {
  return {
    cells: cellsFromRows(rows),
    slots: ['single', 'single', 'single'],
    score: 0,
    streak: 0,
    linesCleared: 0,
    shapesPlaced: 0,
    randomState: 12345,
    ...overrides,
  };
}

function renderScreen(storedState: GameState) {
  const saveMove = vi.fn();
  const { container } = render(BlockGamePlayScreen, {
    props: {
      storedState,
      saveMove,
      newGamePath: '/games/block-game',
      dashboardPath: '/',
    },
  });
  return { saveMove, container };
}

function firstSlot(): Element {
  const slot = document.querySelector('li.slot');
  if (slot === null) {
    throw new Error('The play screen must show a shape slot');
  }
  return slot;
}

async function dragToTopLeft(): Promise<void> {
  await fireEvent.pointerDown(firstSlot(), {
    pointerId: 1,
    button: 0,
    pointerType: 'mouse',
    clientX: 0,
    clientY: 0,
  });
  await fireEvent.pointerMove(window, { pointerId: 1, clientX: 9, clientY: 9 });
  await fireEvent.pointerUp(window, { pointerId: 1, clientX: 9, clientY: 9 });
  await tick();
}

beforeEach(() => {
  stubBlockBoardMetrics();
  soundPlayerMock.play.mockReset();
  soundPlayerMock.play.mockReturnValue('發');
  soundPlayerMock.preload.mockReset();
  Object.defineProperty(HTMLElement.prototype, 'setPointerCapture', {
    configurable: true,
    value: () => undefined,
  });
});

afterEach(cleanup);

describe('games/block-game/BlockGamePlayScreen.svelte placement', () => {
  it('BlockGamePlayScreen_refuses_a_destination_where_the_shape_does_not_fit_with_its_message_and_sound_without_saving', async () => {
    const { saveMove } = renderScreen(
      state([
        '0.........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
      ]),
    );
    await dragToTopLeft();
    expect(screen.getByText('That shape does not fit there')).toBeTruthy();
    expect(soundPlayerMock.play).toHaveBeenCalledWith(BLOCK_GAME_SOUNDS.invalidDrop);
    expect(saveMove).not.toHaveBeenCalled();
    expect(firstSlot().getAttribute('aria-label')).toContain('1 block');
    expect(firstSlot().classList.contains('returned')).toBe(true);
  });

  it('BlockGamePlayScreen_refuses_a_selected_destination_and_keeps_the_slot_pressed_and_the_destination_buttons', async () => {
    const { saveMove } = renderScreen(
      state([
        '0.........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
      ]),
    );
    const slot = screen.getByRole('button', { name: /^Slot 1:/ });
    await fireEvent.click(slot);
    expect(slot.getAttribute('aria-pressed')).toBe('true');
    await fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 1' }));
    expect(screen.getByText('That shape does not fit there')).toBeTruthy();
    const pressedSlot = screen.getByRole('button', { name: /^Slot 1:/ });
    expect(pressedSlot.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getAllByRole('button', { name: /^Row \d+, column \d+$/ })).toHaveLength(100);
    expect(saveMove).not.toHaveBeenCalled();
  });

  it('BlockGamePlayScreen_still_places_a_dragged_shape_with_its_landing_and_line_clear_preview_and_cancels_a_drag_without_a_move', async () => {
    const { saveMove, container } = renderScreen(
      state([
        '.000000000',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
      ]),
    );
    await fireEvent.pointerDown(firstSlot(), {
      pointerId: 1,
      button: 0,
      pointerType: 'mouse',
      clientX: 0,
      clientY: 0,
    });
    await fireEvent.pointerMove(window, { pointerId: 1, clientX: 9, clientY: 9 });
    await tick();
    expect(container.querySelectorAll('.cell.ghost')).toHaveLength(1);
    expect(container.querySelectorAll('.cell.clearing')).toHaveLength(10);
    await fireEvent.pointerCancel(window, { pointerId: 1 });
    await tick();
    expect(container.querySelectorAll('.cell.ghost')).toHaveLength(0);
    expect(saveMove).not.toHaveBeenCalled();

    await dragToTopLeft();
    expect(saveMove).toHaveBeenCalledWith({
      type: 'place-shape',
      slotIndex: 0,
      topRow: 0,
      leftColumn: 0,
    });
    expect(soundPlayerMock.play).toHaveBeenCalledWith(lineClearSound(1, 1));
    expect(container.querySelectorAll('.flash')).toHaveLength(10);
    const values = [...document.querySelectorAll('.status-bar dd')].map(
      (value) => value.textContent,
    );
    expect(values).toEqual(['11', '1', '1']);
    expect(screen.getByText('+11', { exact: true })).toBeTruthy();
    expect(screen.getByText('發', { exact: true })).toBeTruthy();
  });

  it('BlockGamePlayScreen_plays_the_quiet_placement_sound_when_no_line_clears_and_the_game_continues', async () => {
    const { saveMove } = renderScreen(state(EMPTY_ROWS));
    await dragToTopLeft();
    expect(soundPlayerMock.play).toHaveBeenNthCalledWith(1, BLOCK_GAME_SOUNDS.pickUp);
    expect(soundPlayerMock.play).toHaveBeenLastCalledWith(BLOCK_GAME_SOUNDS.place);
    expect(soundPlayerMock.play).not.toHaveBeenCalledWith(BLOCK_GAME_SOUNDS.gameOver);
    expect(saveMove).toHaveBeenCalledWith({
      type: 'place-shape',
      slotIndex: 0,
      topRow: 0,
      leftColumn: 0,
    });
  });

  it('BlockGamePlayScreen_plays_the_picked_up_placement_and_game_over_sounds_with_the_game_over_sound_alone_when_a_placement_ends_the_game', async () => {
    const { saveMove } = renderScreen(
      state(INVERTED_CHECKERBOARD_ROWS, {
        slots: ['single', 'square-2', null],
        shapesPlaced: 1,
        score: 419,
        linesCleared: 17,
      }),
    );
    await dragToTopLeft();
    expect(soundPlayerMock.play).toHaveBeenNthCalledWith(1, BLOCK_GAME_SOUNDS.pickUp);
    expect(soundPlayerMock.play).toHaveBeenLastCalledWith(BLOCK_GAME_SOUNDS.gameOver);
    expect(soundPlayerMock.play).not.toHaveBeenCalledWith(BLOCK_GAME_SOUNDS.place);
    expect(saveMove).toHaveBeenCalled();
    expect(saveMove.mock.calls.at(-1)?.[0]).toEqual({
      type: 'place-shape',
      slotIndex: 0,
      topRow: 0,
      leftColumn: 0,
    });
    expect(screen.getByRole('heading', { name: 'Game over' })).toBeTruthy();
    expect(screen.getByText('Final score 420 with 17 lines cleared')).toBeTruthy();
  });

  it('BlockGamePlayScreen_shows_the_score_streak_and_lines_during_play_and_the_game_over_panel_with_the_final_result', async () => {
    renderScreen(
      state(INVERTED_CHECKERBOARD_ROWS, {
        score: 12,
        streak: 3,
        linesCleared: 5,
        shapesPlaced: 3,
      }),
    );
    const values = [...document.querySelectorAll('.status-bar dd')].map(
      (value) => value.textContent,
    );
    expect(values).toEqual(['12', '3', '5']);
    cleanup();

    renderScreen(
      state(INVERTED_CHECKERBOARD_ROWS, {
        slots: ['single', 'square-2', null],
        shapesPlaced: 1,
        score: 419,
        linesCleared: 17,
      }),
    );
    await dragToTopLeft();
    expect(screen.getByRole('heading', { name: 'Game over' })).toBeTruthy();
    expect(screen.getByText('Final score 420 with 17 lines cleared')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'New Game' }).getAttribute('href')).toBe(
      '/games/block-game',
    );
    expect(screen.getByRole('link', { name: 'Dashboard' }).getAttribute('href')).toBe('/');
  });
});
