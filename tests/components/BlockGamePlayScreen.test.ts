import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameState } from '@local/block-game';
import { BAD_SOUND, CHEER_SOUND } from '../../apps/web/src/audio/clip-sounds.js';
import { getSoundPlayer } from '../../apps/web/src/audio/sound-player.js';
import {
  BLOCK_GAME_SOUNDS,
  lineClearSound,
} from '../../apps/web/src/games/block-game/block-game-sounds.js';
import BlockGamePlayScreen from '../../apps/web/src/games/block-game/BlockGamePlayScreen.svelte';
import { cellsFromRows, CHECKERBOARD_ROWS } from '../../packages/block-game/src/test-support.js';
import { stubBlockBoardMetrics } from './block-game-board-metrics.js';
import {
  expectSoundPlayed,
  hasPlayedSoundClip,
  installAudioStub,
  spokenWordsIn,
  type AudioStub,
} from './boundary-stubs.js';

const INVERTED_CHECKERBOARD_ROWS = Array.from({ length: 10 }, (_, row) =>
  row % 2 === 0 ? '.0.0.0.0.0' : '0.0.0.0.0.',
);
const EMPTY_ROWS = Array.from({ length: 10 }, () => '..........');
const CHEER_WORDS = spokenWordsIn(CHEER_SOUND);
const CURSE_WORDS = spokenWordsIn(BAD_SOUND);

let audio: AudioStub;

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
  const saveMove = vi.fn<(move: unknown, options?: { readonly endsGame?: boolean }) => void>();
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

function firstSlot(): HTMLElement {
  const slot = document.querySelector('li.slot');
  if (!(slot instanceof HTMLElement)) {
    throw new Error('The play screen must show a shape slot');
  }
  return slot;
}

function slotButton(slotNumber: number): HTMLElement {
  return screen.getByRole('button', { name: new RegExp(`^Slot ${String(slotNumber)}:`) });
}

function slotAriaLabel(button: HTMLElement): string {
  const labelledBy = button.getAttribute('aria-labelledby');
  expect(labelledBy).not.toBeNull();
  const labelElement = labelledBy === null ? null : document.getElementById(labelledBy);
  expect(labelElement).toBe(button.closest('li'));
  return labelElement?.getAttribute('aria-label') ?? '';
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

async function dragFromFirstSlotOutsideTheBoard(): Promise<void> {
  await fireEvent.pointerDown(firstSlot(), {
    pointerId: 1,
    button: 0,
    pointerType: 'mouse',
    clientX: 100,
    clientY: 100,
  });
  await fireEvent.pointerMove(window, { pointerId: 1, clientX: 2000, clientY: 2000 });
  await fireEvent.pointerUp(window, { pointerId: 1, clientX: 2000, clientY: 2000 });
  await tick();
}

beforeEach(() => {
  stubBlockBoardMetrics();
  audio = installAudioStub();
  Object.defineProperty(HTMLElement.prototype, 'setPointerCapture', {
    configurable: true,
    value: () => undefined,
  });
});

afterEach(() => {
  audio.reset();
  cleanup();
  vi.unstubAllGlobals();
});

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
    await expectSoundPlayed(audio, BLOCK_GAME_SOUNDS.invalidDrop);
    const curse = document.querySelector('.curse-words');
    expect(CURSE_WORDS).toContain(curse?.textContent ?? '');
    expect(curse?.closest('.over-cell')?.getAttribute('style')).toMatch(/--row:\s*0/);
    expect(curse?.closest('.over-cell')?.getAttribute('style')).toMatch(/--column:\s*0/);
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
    await expectSoundPlayed(audio, lineClearSound(1, 1));
    expect(container.querySelectorAll('.flash')).toHaveLength(10);
    const values = [...document.querySelectorAll('.status-bar dd')].map(
      (value) => value.textContent,
    );
    expect(values).toEqual(['11', '1', '1']);
    expect(screen.getByText('+11', { exact: true })).toBeTruthy();
    const cheerWords = document.querySelector('.cheer-words')?.textContent ?? '';
    expect(CHEER_WORDS).toContain(cheerWords);
  });

  it('BlockGamePlayScreen_plays_the_quiet_placement_sound_when_no_line_clears_and_the_game_continues', async () => {
    const { saveMove } = renderScreen(state(EMPTY_ROWS));
    await dragToTopLeft();
    await expectSoundPlayed(audio, BLOCK_GAME_SOUNDS.pickUp);
    await expectSoundPlayed(audio, BLOCK_GAME_SOUNDS.place);
    expect(hasPlayedSoundClip(audio, BLOCK_GAME_SOUNDS.gameOver)).toBe(false);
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
    await expectSoundPlayed(audio, BLOCK_GAME_SOUNDS.pickUp);
    await expectSoundPlayed(audio, BLOCK_GAME_SOUNDS.gameOver);
    expect(hasPlayedSoundClip(audio, BLOCK_GAME_SOUNDS.place)).toBe(false);
    const curse = document.querySelector('.curse-words');
    expect(CURSE_WORDS).toContain(curse?.textContent ?? '');
    expect(curse?.closest('.over-cell')?.getAttribute('style')).toMatch(/--row:\s*0/);
    expect(curse?.closest('.over-cell')?.getAttribute('style')).toMatch(/--column:\s*0/);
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

  it('BlockGamePlayScreen_releases_a_dragged_shape_outside_the_board_without_selecting_or_deselecting_its_slot_and_without_saving_a_move', async () => {
    const { saveMove } = renderScreen(state(EMPTY_ROWS));
    await dragFromFirstSlotOutsideTheBoard();
    expect(screen.queryAllByRole('button', { name: /^Row \d+, column \d+$/ })).toHaveLength(0);
    expect(firstSlot().classList.contains('selected')).toBe(false);
    expect(saveMove).not.toHaveBeenCalled();

    const firstButton = slotButton(1);
    await fireEvent.pointerDown(firstButton, {
      pointerId: 2,
      button: 0,
      pointerType: 'mouse',
      clientX: 0,
      clientY: 0,
    });
    await fireEvent.pointerUp(window, {
      pointerId: 2,
      button: 0,
      pointerType: 'mouse',
      clientX: 0,
      clientY: 0,
    });
    expect(screen.getAllByRole('button', { name: /^Row \d+, column \d+$/ })).toHaveLength(100);
    await dragFromFirstSlotOutsideTheBoard();
    expect(screen.getAllByRole('button', { name: /^Row \d+, column \d+$/ })).toHaveLength(100);
    expect(firstSlot().classList.contains('selected')).toBe(true);
    expect(saveMove).not.toHaveBeenCalled();
  });

  it('BlockGamePlayScreen_passes_the_placement_move_that_ends_the_game_to_saveMove_with_endsGame_true', async () => {
    const { saveMove } = renderScreen(
      state(INVERTED_CHECKERBOARD_ROWS, {
        slots: ['single', 'square-2', null],
        shapesPlaced: 1,
        score: 419,
        linesCleared: 17,
      }),
    );
    await dragToTopLeft();
    expect(screen.getByRole('heading', { name: 'Game over' })).toBeTruthy();
    expect(saveMove).toHaveBeenCalledWith(
      { type: 'place-shape', slotIndex: 0, topRow: 0, leftColumn: 0 },
      { endsGame: true },
    );
  });
});

describe('games/block-game/BlockGamePlayScreen.svelte selection', () => {
  it('BlockGamePlayScreen_selects_a_slot_and_a_destination_cell_moves_focus_to_the_first_destination_cell_previews_the_focused_cell_places_the_shape_and_saves_the_move', async () => {
    const { saveMove, container } = renderScreen(
      state(EMPTY_ROWS, { slots: ['square-2', 'single', 'single'] }),
    );
    await fireEvent.click(slotButton(1));
    expect(screen.getAllByRole('button', { name: /^Row \d+, column \d+$/ })).toHaveLength(100);
    await fireEvent.click(slotButton(1));
    expect(screen.queryAllByRole('button', { name: /^Row \d+, column \d+$/ })).toHaveLength(0);

    await fireEvent.keyDown(slotButton(1), { key: 'Enter' });
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Row 1, column 1');
    const destination = screen.getByRole('button', { name: 'Row 3, column 4' });
    await fireEvent.focus(destination);
    expect(container.querySelectorAll('.cell.ghost')).toHaveLength(4);
    await fireEvent.keyDown(destination, { key: 'Enter' });
    await tick();

    expect(saveMove).toHaveBeenCalledWith({
      type: 'place-shape',
      slotIndex: 0,
      topRow: 2,
      leftColumn: 3,
    });
    expect(slotAriaLabel(slotButton(1))).toContain('empty');
    const values = [...document.querySelectorAll('.status-bar dd')].map(
      (value) => value.textContent,
    );
    expect(values[0]).toBe('4');
  });

  it('BlockGamePlayScreen_shows_the_next_hand_after_the_third_placement', async () => {
    renderScreen(state(EMPTY_ROWS, { slots: ['single', 'single', 'single'] }));
    for (let placement = 0; placement < 3; placement += 1) {
      await fireEvent.click(slotButton(placement + 1));
      await fireEvent.click(
        screen.getByRole('button', {
          name: `Row 1, column ${String(placement + 1)}`,
        }),
      );
    }
    const slots = screen.getAllByRole('button', { name: /^Slot \d+:/ });
    expect(slots).toHaveLength(3);
    for (const slot of slots) {
      expect(slotAriaLabel(slot)).not.toContain('empty');
    }
  });

  it('BlockGamePlayScreen_refuses_an_activated_empty_slot_with_its_message_bad_sound_and_floating_curse_over_that_slot', async () => {
    const { saveMove } = renderScreen(
      state(EMPTY_ROWS, {
        slots: [null, 'single', 'single'],
        shapesPlaced: 1,
      }),
    );
    await fireEvent.click(slotButton(1));
    expect(screen.getByText('That slot is empty')).toBeTruthy();
    expect(slotButton(1).classList.contains('returned')).toBe(true);
    await expectSoundPlayed(audio, BLOCK_GAME_SOUNDS.invalidDrop);
    const slotCurse = firstSlot().querySelector('.curse-words');
    expect(CURSE_WORDS).toContain(slotCurse?.textContent ?? '');
    expect(saveMove).not.toHaveBeenCalled();
  });

  it('BlockGamePlayScreen_keeps_floating_blessings_and_curses_visible_while_muted_with_zero_audio', async () => {
    getSoundPlayer().setMuted(true);
    renderScreen(
      state(
        [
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
        ],
        { slots: ['single', null, 'single'], shapesPlaced: 1 },
      ),
    );
    await fireEvent.click(slotButton(2));
    expect(CURSE_WORDS).toContain(
      document.querySelectorAll('li.slot')[1]?.querySelector('.curse-words')?.textContent ?? '',
    );
    await dragToTopLeft();
    expect(CHEER_WORDS).toContain(document.querySelector('.cheer-words')?.textContent ?? '');
    expect(audio.tones).toHaveLength(0);
    expect(audio.clips).toHaveLength(0);
  });

  it('BlockGamePlayScreen_ignores_slot_activation_after_game_over', () => {
    renderScreen(
      state(CHECKERBOARD_ROWS, {
        slots: ['square-2', null, null],
        shapesPlaced: 2,
      }),
    );
    expect(screen.getByRole('heading', { name: 'Game over' })).toBeTruthy();
    expect(screen.queryAllByRole('button', { name: /^Slot \d+:/ })).toHaveLength(0);
  });
});
