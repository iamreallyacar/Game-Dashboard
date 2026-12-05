import { expect, test } from '@playwright/test';
import { audioStarts, installAudioRecorder } from './m3-helpers.js';
import { clearSlot, createPlayer, resetGameData, uniquePlayerId } from './m2-helpers.js';
import {
  blockCellButtons,
  blockStatusValues,
  chooseBlockCell,
  dragBlockSlotToCell,
  expectFilledBlockCells,
  openSeededBlockGame,
  readBlockBoard,
  selectBlockSlot,
} from './m4-helpers.js';

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5_000);
});

test.afterEach(() => {
  resetGameData();
});

const EMPTY_ROWS = Array.from({ length: 10 }, () => '..........');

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
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/moves')) {
      requests.push(request.url());
    }
  });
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

test('REQ_17_6_a_refused_placement_plays_the_wrong_placement_sound', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Kai');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);
  await openSeededBlockGame(page, {
    playerId,
    saveId: 'b23e4567-e89b-12d3-a456-426614174000',
    slots: ['square-2', 'single', 'single'],
    rows: ['0.........', ...EMPTY_ROWS.slice(1)],
    score: 0,
    linesCleared: 0,
  });
  await dragBlockSlotToCell(page, 0, 'square-2', 0, 0);
  await expect(page.getByText('That shape does not fit there')).toBeVisible();
  const starts = await audioStarts(page);
  expect(starts.filter((start) => start === 'tone').length).toBeGreaterThanOrEqual(3);
  await clearSlot(page, 'block-game', 1);
});
