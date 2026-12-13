import { expect, test, type Page } from '@playwright/test';
import {
  audioEvents,
  clipUrls,
  installAudioRecorder,
  isBadClipUrl,
  waitForClipEvent,
} from './audio-recorder.js';
import {
  blockCellButtons,
  blockStatusValues,
  chooseBlockCell,
  dragBlockSlotToCell,
  expectFilledBlockCells,
  openSeededBlockGame,
  readBlockBoard,
  selectBlockSlot,
  startDragBlockSlotToCell,
} from './block-game-helpers.js';
import { clearSlot, createPlayer, resetGameData, uniquePlayerId } from './dashboard-helpers.js';

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5_000);
});

test.afterEach(() => {
  resetGameData();
});

const EMPTY_ROWS = Array.from({ length: 10 }, () => '..........');

interface Point {
  readonly x: number;
  readonly y: number;
}

function movesRequests(page: Page): string[] {
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/moves')) {
      requests.push(request.url());
    }
  });
  return requests;
}

async function slotCenter(page: Page, slotIndex: number): Promise<Point> {
  const slot = page.locator('li.slot').nth(slotIndex);
  await slot.scrollIntoViewIfNeeded();
  const box = await slot.boundingBox();
  if (box === null) {
    throw new Error(`The shape slot ${String(slotIndex + 1)} must be on screen`);
  }
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

test('REQ_17_1_SYS_20_dragging_a_2_by_2_square_to_row_3_column_4_fills_its_four_cells', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Faye');
  await createPlayer(page, playerId);
  await openSeededBlockGame(page, {
    playerId,
    saveId: '623e4567-e89b-12d3-a456-426614174000',
    slots: ['square-2', 'single', 'single'],
    rows: EMPTY_ROWS,
    score: 0,
    linesCleared: 0,
  });
  await dragBlockSlotToCell(page, 0, 'square-2', 2, 3);
  await expectFilledBlockCells(page, [23, 24, 33, 34]);
  expect((await blockStatusValues(page))[0]).toBe('4');
  await clearSlot(page, 'block-game', 1);
});

test('REQ_17_2_SYS_20_selecting_a_shapes_slot_then_row_3_column_4_places_it_without_a_drag', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Gail');
  await createPlayer(page, playerId);
  await openSeededBlockGame(page, {
    playerId,
    saveId: '723e4567-e89b-12d3-a456-426614174000',
    slots: ['square-2', 'single', 'single'],
    rows: EMPTY_ROWS,
    score: 0,
    linesCleared: 0,
  });
  await selectBlockSlot(page, 0);
  expect(await blockCellButtons(page)).toHaveLength(100);
  await chooseBlockCell(page, 2, 3);
  await expectFilledBlockCells(page, [23, 24, 33, 34]);
  expect((await blockStatusValues(page))[0]).toBe('4');
  await clearSlot(page, 'block-game', 1);
});

test('REQ_17_3_a_refused_selection_keeps_the_shape_in_its_slot_and_marks_the_slot', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Hana');
  await createPlayer(page, playerId);
  await openSeededBlockGame(page, {
    playerId,
    saveId: '823e4567-e89b-12d3-a456-426614174000',
    slots: ['square-2', 'single', 'single'],
    rows: ['0.........', ...EMPTY_ROWS.slice(1)],
    score: 0,
    linesCleared: 0,
  });
  const requests = movesRequests(page);
  await selectBlockSlot(page, 0);
  await chooseBlockCell(page, 0, 0);
  await expect(page.getByText('That shape does not fit there')).toBeVisible();
  await expect(page.locator('li.slot').nth(0)).toHaveAttribute('aria-label', /4 blocks/);
  await expect(page.locator('li.slot').nth(0)).toHaveClass(/returned/);
  expect(requests).toHaveLength(0);
  expect((await blockStatusValues(page))[0]).toBe('0');
  await clearSlot(page, 'block-game', 1);
});

test('REQ_17_4_SYS_20_a_destination_cell_previews_the_cells_and_lines_before_placement', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Iris');
  await createPlayer(page, playerId);
  await openSeededBlockGame(page, {
    playerId,
    saveId: '923e4567-e89b-12d3-a456-426614174000',
    slots: ['square-2', 'single', 'single'],
    rows: [...EMPTY_ROWS.slice(0, 2), '000..00000', ...EMPTY_ROWS.slice(3)],
    score: 0,
    linesCleared: 0,
  });
  await selectBlockSlot(page, 0);
  await page.getByRole('button', { name: 'Row 3, column 4', exact: true }).hover();
  await expect(page.locator('.cell.ghost')).toHaveCount(4);
  await expect(page.locator('.cell.clearing')).toHaveCount(10);
  await chooseBlockCell(page, 2, 3);
  await expect(page.locator('.cell.clearing')).toHaveCount(0);
  await clearSlot(page, 'block-game', 1);
});

test('REQ_17_4_SYS_20_dragging_a_shape_over_the_board_previews_the_cells_and_lines_before_drop', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Inez');
  await createPlayer(page, playerId);
  await openSeededBlockGame(page, {
    playerId,
    saveId: '933e4567-e89b-12d3-a456-426614174000',
    slots: ['square-2', 'single', 'single'],
    rows: [...EMPTY_ROWS.slice(0, 2), '000..00000', ...EMPTY_ROWS.slice(3)],
    score: 0,
    linesCleared: 0,
  });
  const drop = await startDragBlockSlotToCell(page, 0, 'square-2', 2, 3);
  await expect(page.locator('.cell.ghost')).toHaveCount(4);
  await expect(page.locator('.cell.clearing')).toHaveCount(10);
  await drop();
  await expect(page.locator('.cell.clearing')).toHaveCount(0);
  await expectFilledBlockCells(page, [33, 34]);
  await clearSlot(page, 'block-game', 1);
});

test('REQ_17_5_REQ_17_7_a_placed_shape_keeps_its_colour_and_can_wrap_a_filled_cell_in_a_gap', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Jade');
  await createPlayer(page, playerId);
  await openSeededBlockGame(page, {
    playerId,
    saveId: 'a23e4567-e89b-12d3-a456-426614174000',
    slots: ['corner-big-top-left', 'single', 'single'],
    rows: ['..........', '.0........', ...EMPTY_ROWS.slice(2)],
    score: 0,
    linesCleared: 0,
  });
  await dragBlockSlotToCell(page, 0, 'corner-big-top-left', 0, 0);
  await expectFilledBlockCells(page, [0, 1, 2, 10, 11, 20]);
  const colours = await readBlockBoard(page);
  const ownColours = [0, 1, 2, 10, 20].map((index) => colours[index]);
  expect(new Set(ownColours).size).toBe(1);
  expect(ownColours[0]).not.toBe(colours[11]);
  await clearSlot(page, 'block-game', 1);
});

test('REQ_17_6_a_refused_placement_and_empty_slot_selection_play_a_bad_sound_and_float_error_curse_words', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Kai');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);
  await openSeededBlockGame(page, {
    playerId,
    saveId: 'b23e4567-e89b-12d3-a456-426614174000',
    slots: ['square-2', null, 'single'],
    rows: ['0.........', ...EMPTY_ROWS.slice(1)],
    score: 0,
    linesCleared: 0,
    shapesPlaced: 1,
  });

  const beforeDrop = (await audioEvents(page)).length;
  await dragBlockSlotToCell(page, 0, 'square-2', 0, 0);
  await expect(page.getByText('That shape does not fit there')).toBeVisible();
  await waitForClipEvent(page, beforeDrop);
  const dropUrls = clipUrls((await audioEvents(page)).slice(beforeDrop));
  expect(dropUrls.length).toBeGreaterThan(0);
  expect(dropUrls.every(isBadClipUrl)).toBe(true);
  const boardCurseCell = page.locator('.board .over-cell', { has: page.locator('.curse-words') });
  const boardCurse = boardCurseCell.locator('.curse-words');
  await expect(boardCurse).toBeVisible();
  await expect(boardCurseCell).toHaveAttribute('style', /--row:\s*0/);
  await expect(boardCurseCell).toHaveAttribute('style', /--column:\s*0/);
  const boardStyle = await boardCurse.evaluate((element) => ({
    color: getComputedStyle(element).color,
    duration: getComputedStyle(element).animationDuration,
  }));
  expect(boardStyle.color).toBe('rgb(165, 54, 44)');
  expect(['2s', '2000ms']).toContain(boardStyle.duration);

  const beforeEmptySlot = (await audioEvents(page)).length;
  await selectBlockSlot(page, 1);
  await expect(page.getByText('That slot is empty')).toBeVisible();
  await waitForClipEvent(page, beforeEmptySlot);
  const slotUrls = clipUrls((await audioEvents(page)).slice(beforeEmptySlot));
  expect(slotUrls.length).toBeGreaterThan(0);
  expect(slotUrls.every(isBadClipUrl)).toBe(true);
  const slotCurse = page.locator('li.slot').nth(1).locator('.curse-words');
  await expect(slotCurse).toBeVisible();
  const slotStyle = await slotCurse.evaluate((element) => ({
    color: getComputedStyle(element).color,
    duration: getComputedStyle(element).animationDuration,
  }));
  expect(slotStyle.color).toBe('rgb(165, 54, 44)');
  expect(['2s', '2000ms']).toContain(slotStyle.duration);
  await clearSlot(page, 'block-game', 1);
});

test('SYS_20_a_wobbly_pointer_tap_on_a_block_slot_selects_it_once_without_deselecting', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Lena');
  await createPlayer(page, playerId);
  await openSeededBlockGame(page, {
    playerId,
    saveId: 'e23e4567-e89b-12d3-a456-426614174000',
    slots: ['square-2', 'single', 'single'],
    rows: EMPTY_ROWS,
    score: 0,
    linesCleared: 0,
  });
  const requests = movesRequests(page);
  const start = await slotCenter(page, 0);
  const wobbled = { x: start.x + 3, y: start.y + 2 };

  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(wobbled.x, wobbled.y, { steps: 2 });
  await expect(page.locator('.dragged-shape')).toHaveCount(0);
  await page.mouse.up();

  await expect(page.getByRole('button', { name: /^Slot 1:/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('button', { name: /^Row \d+, column \d+$/ })).toHaveCount(100);
  expect(requests).toHaveLength(0);
});

test('SYS_20_a_block_drag_released_off_the_board_cancels_without_selecting_or_saving', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Milo');
  await createPlayer(page, playerId);
  await openSeededBlockGame(page, {
    playerId,
    saveId: 'f23e4567-e89b-12d3-a456-426614174000',
    slots: ['square-2', 'single', 'single'],
    rows: EMPTY_ROWS,
    score: 0,
    linesCleared: 0,
  });
  const requests = movesRequests(page);
  const start = await slotCenter(page, 0);
  const offBoard = { x: 20, y: 20 };

  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(offBoard.x, offBoard.y, { steps: 8 });
  await expect(page.locator('.dragged-shape')).toHaveCount(1);
  await page.mouse.up();

  await expect(page.getByRole('button', { name: /^Slot 1:/ })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await expect(page.getByRole('button', { name: /^Row \d+, column \d+$/ })).toHaveCount(0);
  await expect(page.locator('.dragged-shape')).toHaveCount(0);
  expect(requests).toHaveLength(0);
});
