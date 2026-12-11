import { expect, type Page } from '@playwright/test';
import { isDigit, type Cell, type Digit } from '../../packages/number-game/src/cell.js';
import { findAllValidPairs, findValidPair } from '../../packages/number-game/src/find-pair.js';
import { expectNumberBoard, seedNumberSave, startNumberGame } from './m2-helpers.js';

export interface BoardState {
  readonly cells: readonly Cell[];
  readonly rows: number;
}

const CELL_LABEL = /^Row (\d+), column (\d+): (\d)$/;

export function cellName(index: number, digit: number): string {
  return `Row ${String(Math.floor(index / 10) + 1)}, column ${String((index % 10) + 1)}: ${String(digit)}`;
}

/** Reads the numbered board cells back into a reading-order board, with null for empty cells. */
export async function readNumberBoard(page: Page): Promise<BoardState> {
  const labels = await page
    .locator('.board button.cell')
    .evaluateAll((buttons) => buttons.map((button) => button.getAttribute('aria-label')));
  let rows = 0;
  const cells: Cell[] = [];
  for (const label of labels) {
    if (label === null) {
      continue;
    }
    const match = CELL_LABEL.exec(label);
    if (match === null) {
      throw new Error(`Unexpected board cell label: ${label}`);
    }
    const row = Number(match[1]);
    const column = Number(match[2]);
    const digit = Number(match[3]);
    if (!isDigit(digit)) {
      throw new Error(`Unexpected board digit: ${String(match[3])}`);
    }
    rows = Math.max(rows, row);
    cells[(row - 1) * 10 + (column - 1)] = digit;
  }
  const fullCells = Array.from({ length: rows * 10 }, (_, index) => cells[index] ?? null);
  return { cells: fullCells, rows };
}

export async function clickBoardCells(
  page: Page,
  cells: readonly Cell[],
  indexes: readonly number[],
): Promise<void> {
  for (const index of indexes) {
    const digit = cells[index];
    if (digit === null || digit === undefined) {
      throw new Error(`Cell ${String(index)} is empty and cannot be clicked`);
    }
    await page.getByRole('button', { name: cellName(index, digit), exact: true }).click();
  }
}

export async function clickFirstVisiblePair(page: Page): Promise<void> {
  const board = await readNumberBoard(page);
  const pair = findValidPair(board.cells, 10);
  if (pair === null) {
    throw new Error('The board has no visible pair');
  }
  await clickBoardCells(page, board.cells, [pair.firstIndex, pair.secondIndex]);
}

export async function boardHasVisiblePair(page: Page): Promise<boolean> {
  const board = await readNumberBoard(page);
  return findValidPair(board.cells, 10) !== null;
}

export async function visiblePairCount(page: Page): Promise<number> {
  const board = await readNumberBoard(page);
  return findAllValidPairs(board.cells, 10).length;
}

export async function boardDigits(page: Page): Promise<readonly Digit[]> {
  const board = await readNumberBoard(page);
  return board.cells.filter((cell): cell is Digit => cell !== null);
}

export async function statusValues(page: Page): Promise<readonly string[]> {
  return page.locator('.status-bar dd').allTextContents();
}

export async function openSeededNumberGame(
  page: Page,
  rows: readonly string[],
  options: {
    readonly slotNumber?: number;
    readonly playerId: string;
    readonly score?: number;
    readonly stage?: number;
    readonly difficulty?: 'easy' | 'normal' | 'hard';
    readonly addNumbersLeft?: number;
    readonly saveId?: string;
    readonly stateVersion?: number;
  },
): Promise<void> {
  const slotNumber = options.slotNumber ?? 1;
  const saveId = seedNumberSave(slotNumber, options.playerId, {
    rows,
    ...(options.score === undefined ? {} : { score: options.score }),
    ...(options.stage === undefined ? {} : { stage: options.stage }),
    ...(options.difficulty === undefined ? {} : { difficulty: options.difficulty }),
    ...(options.addNumbersLeft === undefined ? {} : { addNumbersLeft: options.addNumbersLeft }),
    ...(options.saveId === undefined ? {} : { savedId: options.saveId }),
    ...(options.stateVersion === undefined ? {} : { stateVersion: options.stateVersion }),
  });
  await page.goto(`/games/number-game/slots/${String(slotNumber)}/saves/${saveId}`);
  await expect(page.locator('.board')).toBeVisible();
}

export async function startAndOpenNumberGame(
  page: Page,
  playerId: string,
  slotNumber: number,
  difficulty: 'easy' | 'normal' | 'hard',
): Promise<void> {
  const started = await startNumberGame(page, playerId, slotNumber, difficulty);
  await page.goto(`/games/number-game/slots/${String(slotNumber)}/saves/${started.saveId}`);
  await expect(page.locator('.board')).toBeVisible();
}

export async function expectBoardAndScores(
  page: Page,
  rows: readonly string[],
  score: string,
): Promise<void> {
  await expectNumberBoard(page, rows);
  await expect(page.locator('.status-bar dd').first()).toHaveText(score);
}

/** Replaces the browser audio so an acceptance test can count the sounds a move starts. */
export async function installAudioRecorder(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const starts: string[] = [];
    Object.defineProperty(window, '__audioStarts', { value: starts, writable: true });

    class FakeGain {
      readonly gain = {
        value: 1,
        setValueAtTime: () => undefined,
        linearRampToValueAtTime: () => undefined,
        exponentialRampToValueAtTime: () => undefined,
      };

      connect(node: unknown): unknown {
        return node;
      }
    }

    class FakeOscillator {
      connect(node: unknown): unknown {
        return node;
      }

      start(): void {
        starts.push('tone');
      }

      stop(): void {
        // The fake envelope ends the tone.
      }
    }

    class FakeAudioContext {
      readonly state = 'running';
      readonly currentTime = 0;
      readonly destination = {};

      createGain(): FakeGain {
        return new FakeGain();
      }

      createOscillator(): FakeOscillator {
        return new FakeOscillator();
      }

      createBufferSource(): {
        buffer: unknown;
        connect: (node: unknown) => unknown;
        start: () => void;
      } {
        return {
          buffer: null,
          connect: (node) => node,
          start: () => {
            starts.push('clip');
          },
        };
      }

      decodeAudioData(): Promise<object> {
        return Promise.resolve({});
      }

      resume(): Promise<void> {
        return Promise.resolve();
      }
    }

    Object.defineProperty(window, 'AudioContext', { value: FakeAudioContext, writable: true });
    Object.defineProperty(window, 'OscillatorNode', { value: FakeOscillator, writable: true });
    Object.defineProperty(window, 'GainNode', { value: FakeGain, writable: true });
  });
}

export async function audioStarts(page: Page): Promise<readonly string[]> {
  return page.evaluate(() => {
    const starts = (window as unknown as { readonly __audioStarts?: readonly string[] })
      .__audioStarts;
    return starts ?? [];
  });
}

export async function waitForMoreAudioStarts(page: Page, previousCount: number): Promise<void> {
  await expect.poll(async () => (await audioStarts(page)).length).toBeGreaterThan(previousCount);
}
