// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameState } from '@local/block-game';
import BlockGamePlayScreen from '../../apps/web/src/games/block-game/BlockGamePlayScreen.svelte';
import { cellsFromRows, CHECKERBOARD_ROWS } from '../../packages/block-game/src/test-support.js';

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
    slots: ['square-2', 'single', 'single'],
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

function slotButton(slotNumber: number): HTMLElement {
  return screen.getByRole('button', { name: new RegExp(`^Slot ${String(slotNumber)}:`) });
}

/** The button takes its accessible name from the list item it points at with aria-labelledby. */
function slotAriaLabel(button: HTMLElement): string {
  const labelledBy = button.getAttribute('aria-labelledby');
  expect(labelledBy).not.toBeNull();
  const labelElement = labelledBy === null ? null : document.getElementById(labelledBy);
  expect(labelElement).toBe(button.closest('li'));
  return labelElement?.getAttribute('aria-label') ?? '';
}

beforeEach(() => {
  soundPlayerMock.play.mockReset();
  soundPlayerMock.play.mockReturnValue('發');
  soundPlayerMock.preload.mockReset();
  Object.defineProperty(HTMLElement.prototype, 'setPointerCapture', {
    configurable: true,
    value: () => undefined,
  });
});

afterEach(cleanup);

describe('games/block-game/BlockGamePlayScreen.svelte selection', () => {
  it('BlockGamePlayScreen_selects_a_slot_and_a_destination_cell_moves_focus_to_the_first_destination_cell_previews_the_focused_cell_places_the_shape_and_saves_the_move', async () => {
    const { saveMove, container } = renderScreen(
      state(Array.from({ length: 10 }, () => '..........')),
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
    renderScreen(
      state(
        Array.from({ length: 10 }, () => '..........'),
        {
          slots: ['single', 'single', 'single'],
        },
      ),
    );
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

  it('BlockGamePlayScreen_refuses_an_activated_empty_slot_with_its_message_and_marks_that_slot', async () => {
    const { saveMove } = renderScreen(
      state(
        Array.from({ length: 10 }, () => '..........'),
        {
          slots: [null, 'single', 'single'],
          shapesPlaced: 1,
        },
      ),
    );
    await fireEvent.click(slotButton(1));
    expect(screen.getByText('That slot is empty')).toBeTruthy();
    expect(slotButton(1).classList.contains('returned')).toBe(true);
    expect(saveMove).not.toHaveBeenCalled();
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
