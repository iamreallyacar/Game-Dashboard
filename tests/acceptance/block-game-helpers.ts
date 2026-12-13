import { expect, type Locator, type Page } from '@playwright/test';
import { getShape, type GameState as BlockGameState, type ShapeId } from '@local/block-game';
import { cellsFromRows as blockCellsFromRows } from '../../packages/block-game/src/test-support.js';
import {
  FIXED_PLAYED_AT,
  blockGameResult,
  blockGameState,
  insertResult,
  insertSave,
} from '../helpers/game-fixtures.js';
import { OTHER_SAVE_ID, SEED_DEVICE, type StartedSave, withDatabase } from './dashboard-helpers.js';

const BOARD_GRID_LINE_PX = 1;
const TOUCH_LIFT_PX = 56;
const DROP_BIAS_CELLS = 0.01;

export async function startBlockGame(
  page: Page,
  playerId: string,
  slotNumber: number,
  device = SEED_DEVICE,
): Promise<StartedSave> {
  const response = await page.request.post(`/api/games/block-game/slots/${String(slotNumber)}`, {
    headers: device,
    data: { playerId, options: {} },
  });
  if (response.status() !== 201) {
    throw new Error(`Could not start Block Game: ${await response.text()}`);
  }
  return (await response.json()) as StartedSave;
}

export function seedBlockSave(
  slotNumber: number,
  playerId: string,
  options: {
    readonly score?: number;
    readonly linesCleared?: number;
    readonly saveId?: string;
    readonly slots?: BlockGameState['slots'];
    readonly rows?: readonly string[];
    readonly shapesPlaced?: number;
    readonly streak?: number;
    readonly randomState?: number;
  } = {},
): string {
  return withDatabase((database) =>
    insertSave(database, {
      gameId: 'block-game',
      slotNumber,
      playerId,
      saveId: options.saveId ?? OTHER_SAVE_ID,
      lastPlayedAt: FIXED_PLAYED_AT,
      state: blockGameState({
        score: options.score ?? 420,
        linesCleared: options.linesCleared ?? 17,
        ...(options.slots === undefined ? {} : { slots: options.slots }),
        ...(options.rows === undefined ? {} : { cells: blockCellsFromRows(options.rows) }),
        ...(options.shapesPlaced === undefined ? {} : { shapesPlaced: options.shapesPlaced }),
        ...(options.streak === undefined ? {} : { streak: options.streak }),
        ...(options.randomState === undefined ? {} : { randomState: options.randomState }),
      }),
    }),
  );
}

export function seedBlockResult(
  playerId: string,
  score: number,
  linesCleared: number,
  finishedAt: string,
): void {
  withDatabase((database) => {
    insertResult(database, blockGameResult(playerId, score, linesCleared, finishedAt));
  });
}

export async function dragFirstShapeToBoard(page: Page): Promise<void> {
  const slot = page.locator('li.slot').first();
  const board = page.locator('[role="img"][aria-label^="Board"]');
  await slot.scrollIntoViewIfNeeded();
  const slotBox = await slot.boundingBox();
  const boardBox = await board.boundingBox();
  if (slotBox === null || boardBox === null) {
    throw new Error('The Block Game slot and board must be on screen');
  }
  const start = { x: slotBox.x + slotBox.width / 2, y: slotBox.y + slotBox.height / 2 };
  const isTouch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  const end = isTouch
    ? { x: boardBox.x + 16, y: boardBox.y + 96 }
    : { x: boardBox.x + 16, y: boardBox.y + 16 };
  if (!isTouch) {
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(end.x, end.y, { steps: 5 });
    await page.mouse.up();
    return;
  }
  const touch = await page.context().newCDPSession(page);
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [start],
  });
  for (let step = 1; step <= 5; step += 1) {
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [
        {
          x: start.x + ((end.x - start.x) * step) / 5,
          y: start.y + ((end.y - start.y) * step) / 5,
        },
      ],
    });
  }
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

export function blockCellName(row: number, column: number): string {
  return `Row ${String(row + 1)}, column ${String(column + 1)}`;
}

export interface OpenSeededBlockOptions {
  readonly slotNumber?: number;
  readonly playerId: string;
  readonly saveId?: string;
  readonly slots?: readonly [ShapeId | null, ShapeId | null, ShapeId | null];
  readonly rows?: readonly string[];
  readonly score?: number;
  readonly linesCleared?: number;
  readonly shapesPlaced?: number;
  readonly streak?: number;
  readonly randomState?: number;
}

export async function openSeededBlockGame(
  page: Page,
  options: OpenSeededBlockOptions,
): Promise<string> {
  const slotNumber = options.slotNumber ?? 1;
  const saveId = seedBlockSave(slotNumber, options.playerId, {
    ...(options.saveId === undefined ? {} : { saveId: options.saveId }),
    score: options.score ?? 420,
    linesCleared: options.linesCleared ?? 17,
    ...(options.slots === undefined ? {} : { slots: options.slots }),
    ...(options.rows === undefined ? {} : { rows: options.rows }),
    ...(options.shapesPlaced === undefined ? {} : { shapesPlaced: options.shapesPlaced }),
    ...(options.streak === undefined ? {} : { streak: options.streak }),
    ...(options.randomState === undefined ? {} : { randomState: options.randomState }),
  });
  await page.goto(`/games/block-game/slots/${String(slotNumber)}/saves/${saveId}`);
  await expect(page.locator('.board')).toBeVisible();
  return saveId;
}

export async function readBlockBoard(page: Page): Promise<readonly (string | null)[]> {
  return page
    .locator('.board .cell')
    .evaluateAll((cells) =>
      cells.map((cell) =>
        cell.classList.contains('filled') ? getComputedStyle(cell).backgroundColor : null,
      ),
    );
}

export async function filledBlockCells(page: Page): Promise<readonly number[]> {
  const colours = await readBlockBoard(page);
  return colours.flatMap((colour, index) => (colour === null ? [] : [index]));
}

export async function expectFilledBlockCells(
  page: Page,
  expected: readonly number[],
): Promise<void> {
  expect(await filledBlockCells(page)).toEqual(
    [...expected].sort((first, second) => first - second),
  );
}

export async function blockStatusValues(page: Page): Promise<readonly string[]> {
  return page.locator('.status-bar dd').allTextContents();
}

async function activate(page: Page, locator: Locator): Promise<void> {
  const isTouch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  if (isTouch) {
    await locator.tap();
    return;
  }
  await locator.click();
}

export async function selectBlockSlot(page: Page, slotIndex: number): Promise<void> {
  await activate(
    page,
    page.getByRole('button', { name: new RegExp(`^Slot ${String(slotIndex + 1)}:`) }),
  );
}

export async function chooseBlockCell(page: Page, row: number, column: number): Promise<void> {
  await activate(page, page.getByRole('button', { name: blockCellName(row, column), exact: true }));
}

export async function blockCellButtons(page: Page): Promise<readonly string[]> {
  return page
    .getByRole('button', { name: /^Row \d+, column \d+$/ })
    .evaluateAll((buttons) => buttons.map((button) => button.getAttribute('aria-label') ?? ''));
}

interface BoardMetrics {
  readonly left: number;
  readonly top: number;
  readonly innerWidth: number;
}

async function boardMetrics(page: Page): Promise<BoardMetrics> {
  const board = page.locator('.board');
  await board.scrollIntoViewIfNeeded();
  return board.evaluate((element) => {
    const rectangle = element.getBoundingClientRect();
    return {
      left: rectangle.left + element.clientLeft,
      top: rectangle.top + element.clientTop,
      innerWidth: element.clientWidth,
    };
  });
}

export async function startDragBlockSlotToCell(
  page: Page,
  slotIndex: number,
  shapeId: ShapeId,
  topRow: number,
  leftColumn: number,
): Promise<() => Promise<void>> {
  const slot = page.locator('li.slot').nth(slotIndex);
  await slot.scrollIntoViewIfNeeded();
  const slotBox = await slot.boundingBox();
  const metrics = await boardMetrics(page);
  if (slotBox === null) {
    throw new Error(`The slot ${String(slotIndex + 1)} must be on screen`);
  }
  const shape = getShape(shapeId);
  const cellPitch = (metrics.innerWidth + BOARD_GRID_LINE_PX) / 10;
  const start = { x: slotBox.x + slotBox.width / 2, y: slotBox.y + slotBox.height / 2 };
  const isTouch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  const verticalGrabCells = isTouch ? shape.height : shape.height / 2;
  const end = {
    x: metrics.left + (leftColumn + shape.width / 2 - DROP_BIAS_CELLS) * cellPitch,
    y:
      metrics.top +
      (topRow + verticalGrabCells - DROP_BIAS_CELLS) * cellPitch +
      (isTouch ? TOUCH_LIFT_PX : 0),
  };
  if (!isTouch) {
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(end.x, end.y, { steps: 5 });
    return async () => {
      await page.mouse.up();
    };
  }
  const touch = await page.context().newCDPSession(page);
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [start],
  });
  for (let step = 1; step <= 5; step += 1) {
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [
        {
          x: start.x + ((end.x - start.x) * step) / 5,
          y: start.y + ((end.y - start.y) * step) / 5,
        },
      ],
    });
  }
  return async () => {
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
}

export async function dragBlockSlotToCell(
  page: Page,
  slotIndex: number,
  shapeId: ShapeId,
  topRow: number,
  leftColumn: number,
): Promise<void> {
  const drop = await startDragBlockSlotToCell(page, slotIndex, shapeId, topRow, leftColumn);
  await drop();
}
