// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameState as BlockGameState } from '@local/block-game';
import type { GameState as NumberGameState } from '@local/number-game';
import BlockGamePlayScreen from '../../apps/web/src/games/block-game/BlockGamePlayScreen.svelte';
import NumberGamePlayScreen from '../../apps/web/src/games/number-game/NumberGamePlayScreen.svelte';
import { cellsFromRows as blockCellsFromRows } from '../../packages/block-game/src/test-support.js';
import { cellsFromRows as numberCellsFromRows } from '../../packages/number-game/src/test-support.js';
import { stubBlockBoardMetrics } from './block-game-board-metrics.js';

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

const EMPTY_ROWS = Array.from({ length: 10 }, () => '..........');
const INVERTED_CHECKERBOARD_ROWS = Array.from({ length: 10 }, (_, row) =>
  row % 2 === 0 ? '.0.0.0.0.0' : '0.0.0.0.0.',
);

function blockState(
  rows: readonly string[],
  overrides: Partial<BlockGameState> = {},
): BlockGameState {
  return {
    cells: blockCellsFromRows(rows),
    slots: ['single', 'single', 'single'],
    score: 0,
    streak: 0,
    linesCleared: 0,
    shapesPlaced: 0,
    randomState: 12345,
    ...overrides,
  };
}

function numberState(
  cells: readonly (number | null)[],
  overrides: Partial<NumberGameState> = {},
): NumberGameState {
  return {
    cells: cells as NumberGameState['cells'],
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

function renderBlockScreen(storedState: BlockGameState) {
  const saveMove = vi.fn<(move: unknown, options?: { readonly endsGame?: boolean }) => void>();
  render(BlockGamePlayScreen, {
    props: { storedState, saveMove, newGamePath: '/games/block-game', dashboardPath: '/' },
  });
  return { saveMove };
}

function renderNumberScreen(storedState: NumberGameState) {
  const saveMove = vi.fn<(move: unknown, options?: { readonly endsGame?: boolean }) => void>();
  render(NumberGamePlayScreen, {
    props: { storedState, saveMove, newGamePath: '/games/number-game', dashboardPath: '/' },
  });
  return { saveMove };
}

function firstBlockSlot(): HTMLElement {
  const slot = document.querySelector('li.slot');
  if (!(slot instanceof HTMLElement)) {
    throw new Error('The play screen must show a shape slot');
  }
  return slot;
}

async function dragFromFirstSlotOutsideTheBoard(): Promise<void> {
  await fireEvent.pointerDown(firstBlockSlot(), {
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
  soundPlayerMock.play.mockReset();
  soundPlayerMock.play.mockReturnValue('發');
  soundPlayerMock.preload.mockReset();
  Object.defineProperty(HTMLElement.prototype, 'setPointerCapture', {
    configurable: true,
    value: () => undefined,
  });
});

afterEach(cleanup);

describe('games/block-game/BlockGamePlayScreen.svelte M7 (SYS-20)', () => {
  it('BlockGamePlayScreen_releases_a_dragged_shape_outside_the_board_without_selecting_or_deselecting_its_slot_and_without_saving_a_move', async () => {
    const { saveMove } = renderBlockScreen(blockState(EMPTY_ROWS));
    await dragFromFirstSlotOutsideTheBoard();
    expect(screen.queryAllByRole('button', { name: /^Row \d+, column \d+$/ })).toHaveLength(0);
    expect(firstBlockSlot().classList.contains('selected')).toBe(false);
    expect(saveMove).not.toHaveBeenCalled();

    const slotButton = screen.getByRole('button', { name: /^Slot 1:/ });
    await fireEvent.pointerDown(slotButton, {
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
    expect(firstBlockSlot().classList.contains('selected')).toBe(true);
    expect(saveMove).not.toHaveBeenCalled();
  });
});

describe('game over moves pass endsGame to the save queue (SYS-5)', () => {
  it('BlockGamePlayScreen_passes_the_placement_move_that_ends_the_game_to_saveMove_with_endsGame_true', async () => {
    const { saveMove } = renderBlockScreen(
      blockState(INVERTED_CHECKERBOARD_ROWS, {
        slots: ['single', 'square-2', null],
        shapesPlaced: 1,
        score: 419,
        linesCleared: 17,
      }),
    );
    await fireEvent.pointerDown(firstBlockSlot(), {
      pointerId: 1,
      button: 0,
      pointerType: 'mouse',
      clientX: 0,
      clientY: 0,
    });
    await fireEvent.pointerMove(window, { pointerId: 1, clientX: 9, clientY: 9 });
    await fireEvent.pointerUp(window, { pointerId: 1, clientX: 9, clientY: 9 });
    await tick();
    expect(screen.getByRole('heading', { name: 'Game over' })).toBeTruthy();
    expect(saveMove).toHaveBeenCalledWith(
      { type: 'place-shape', slotIndex: 0, topRow: 0, leftColumn: 0 },
      { endsGame: true },
    );
  });

  it('NumberGamePlayScreen_passes_the_move_that_ends_the_game_to_saveMove_with_endsGame_true', async () => {
    const { saveMove } = renderNumberScreen(
      numberState(numberCellsFromRows(['11........', '23........']), {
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
});
