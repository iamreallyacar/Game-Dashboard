import { expect, test, type Page } from '@playwright/test';
import { colourCellsFromRows } from '../helpers/m10.js';
import { clearSlot, createPlayer, resetGameData, uniquePlayerId } from './m2-helpers.js';
import { seedColourSave } from './m9-helpers.js';
import {
  clickColourCell,
  expectColourStatus,
  openColourBoard,
  readColourSaveState,
} from './m10-helpers.js';
import { corruptColourSave, seedColourResult } from './m11-helpers.js';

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

const SIX_TILES_ROWS: readonly string[] = [
  'RRBBGG....',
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

const AFTER_RED_POP_ROWS: readonly string[] = [
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  'BBGG......',
];

function slotCard(page: Page, slotNumber: number) {
  return page.locator('li.slot').filter({
    has: page.getByRole('heading', { name: `Slot ${String(slotNumber)}`, exact: true }),
  });
}

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5_000);
});

test.afterEach(() => {
  resetGameData();
});

test('REQ_9_7_REQ_9_8_SYS_9_shows_the_colour_leaderboard_best_first_and_filters_to_a_preset', async ({
  page,
}, testInfo) => {
  const high = uniquePlayerId(testInfo, 'Hana');
  const mid = uniquePlayerId(testInfo, 'Iris');
  const low = uniquePlayerId(testInfo, 'Jun');
  for (const playerId of [high, mid, low]) {
    await createPlayer(page, playerId);
  }
  seedColourResult(high, 5000, 'hard', 37, '2026-01-03T00:00:00.000Z');
  seedColourResult(mid, 2860, 'normal', 4, '2026-01-02T00:00:00.000Z');
  seedColourResult(low, 1200, 'easy', 37, '2026-01-01T00:00:00.000Z');

  await page.goto('/games/colour-game');
  await expect(page.locator('table')).toBeVisible();
  await expect(page.locator('table')).toBeInViewport();
  const rows = page.locator('tbody tr');
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(0)).toContainText(high);
  await expect(rows.nth(0)).toContainText('5000');
  await expect(rows.nth(0)).toContainText('Tiles left 37');
  await expect(rows.nth(0)).toContainText('Difficulty Hard');
  await expect(rows.nth(0)).toContainText('1/3/2026');
  await expect(rows.nth(1)).toContainText(mid);
  await expect(rows.nth(1)).toContainText('2860');
  await expect(rows.nth(1)).toContainText('Tiles left 4');
  await expect(rows.nth(1)).toContainText('Difficulty Normal');
  await expect(rows.nth(2)).toContainText(low);
  await expect(rows.nth(2)).toContainText('1200');
  await expect(rows.nth(2)).toContainText('Difficulty Easy');

  await page.getByLabel('Show').selectOption('hard');
  await expect(rows).toHaveCount(1);
  await expect(rows.nth(0)).toContainText(high);
  await expect(page.locator('tbody')).not.toContainText('Easy');
  await expect(page.locator('tbody')).not.toContainText('Normal');
});

test('REQ_9_9_SYS_9_picking_a_player_shows_their_best_colour_score_for_each_preset', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Kai');
  await createPlayer(page, playerId);
  seedColourResult(playerId, 1200, 'easy', 37, '2026-01-01T00:00:00.000Z');
  seedColourResult(playerId, 2860, 'normal', 4, '2026-01-02T00:00:00.000Z');
  seedColourResult(playerId, 5000, 'hard', 37, '2026-01-03T00:00:00.000Z');
  seedColourResult(playerId, 100, 'easy', 90, '2026-01-04T00:00:00.000Z');

  await page.goto('/games/colour-game');
  await page.getByLabel('Personal bests of').selectOption(playerId);
  const bests = page.locator('.personal-bests li');
  await expect(bests).toHaveCount(3);
  await expect(bests.nth(0)).toContainText('Easy');
  await expect(bests.nth(0)).toContainText('1200');
  await expect(bests.nth(0)).toContainText('Tiles left 37');
  await expect(bests.nth(1)).toContainText('Normal');
  await expect(bests.nth(1)).toContainText('2860');
  await expect(bests.nth(1)).toContainText('Tiles left 4');
  await expect(bests.nth(2)).toContainText('Hard');
  await expect(bests.nth(2)).toContainText('5000');
});

test('REQ_9_11_SYS_9_says_board_cleared_for_a_colour_result_with_no_tiles_left', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Lena');
  await createPlayer(page, playerId);
  seedColourResult(playerId, 6000, 'hard', 0, '2026-01-03T00:00:00.000Z');

  await page.goto('/games/colour-game');
  await expect(page.locator('table')).toBeVisible();
  await expect(page.locator('table')).toBeInViewport();
  const row = page.locator('tbody tr').first();
  await expect(row).toContainText(playerId);
  await expect(row).toContainText('6000');
  await expect(row).toContainText('Tiles left board cleared');
  await expect(row).toContainText('Difficulty Hard');
});

test('REQ_9_10_SYS_9_a_finished_colour_game_records_exactly_one_result_under_its_preset', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Milo');
  await createPlayer(page, playerId);
  await openColourBoard(page, playerId, FOUR_LEFT_ROWS, { score: 490 });
  const cells = colourCellsFromRows(FOUR_LEFT_ROWS);
  await clickColourCell(page, cells, 4);
  const moveResponse = page.waitForResponse((response) => response.url().includes('/moves'));
  await clickColourCell(page, cells, 5);
  expect((await moveResponse).status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'Game over' })).toBeInViewport();

  await page.goto('/games/colour-game');
  const rows = page.locator('tbody tr');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText(playerId);
  await expect(rows.first()).toContainText('1100');
  await expect(rows.first()).toContainText('Tiles left 4');
  await expect(rows.first()).toContainText('Difficulty Normal');
  await expect(rows.first()).toContainText('2026');
});

test('REQ_8_1_REQ_8_2_SYS_8_shows_a_broken_colour_save_beside_readable_slots_and_deletes_only_it', async ({
  page,
}, testInfo) => {
  const readableA = uniquePlayerId(testInfo, 'Nora');
  const brokenPlayer = uniquePlayerId(testInfo, 'Otto');
  const readableB = uniquePlayerId(testInfo, 'Pia');
  for (const playerId of [readableA, brokenPlayer, readableB]) {
    await createPlayer(page, playerId);
  }
  seedColourSave(1, readableA, { score: 10, saveId: '123e4567-e89b-12d3-a456-426614174031' });
  const brokenSaveId = seedColourSave(2, brokenPlayer, {
    saveId: '123e4567-e89b-12d3-a456-426614174032',
  });
  seedColourSave(3, readableB, { score: 20, saveId: '123e4567-e89b-12d3-a456-426614174033' });
  corruptColourSave(brokenSaveId);

  await page.goto('/games/colour-game');
  await expect(slotCard(page, 1).getByText(readableA, { exact: true })).toBeVisible();
  await expect(slotCard(page, 1).getByText('Tiles left')).toBeVisible();
  await expect(slotCard(page, 2).getByText(brokenPlayer, { exact: true })).toBeVisible();
  await expect(slotCard(page, 2).getByText(/broken/i)).toBeVisible();
  await expect(slotCard(page, 2).getByRole('button', { name: 'Continue' })).toHaveCount(0);
  await expect(slotCard(page, 3).getByText(readableB, { exact: true })).toBeVisible();

  page.once('dialog', (dialog) => {
    void dialog.accept();
  });
  await slotCard(page, 2).getByRole('button', { name: 'Delete' }).click();
  await expect(slotCard(page, 2).getByText('Empty', { exact: true })).toBeVisible();
  await expect(slotCard(page, 1).getByText(readableA, { exact: true })).toBeVisible();
  await expect(slotCard(page, 3).getByText(readableB, { exact: true })).toBeVisible();
});

test('REQ_4_5_SYS_4_a_popped_colour_save_opens_on_a_later_device_that_then_holds_the_lock', async ({
  page,
  browser,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Quin');
  await createPlayer(page, playerId);
  const { saveId, path } = await openColourBoard(page, playerId, SIX_TILES_ROWS);
  const cells = colourCellsFromRows(SIX_TILES_ROWS);
  await clickColourCell(page, cells, 0);
  const moveResponse = page.waitForResponse((response) => response.url().includes('/moves'));
  await clickColourCell(page, cells, 1);
  expect((await moveResponse).status()).toBe(200);
  expect(readColourSaveState(saveId)).toMatchObject({ score: 10, tilesLeft: 4 });

  const origin = new URL(page.url()).origin;
  const laterContext = await browser.newContext({ baseURL: origin });
  try {
    const laterPage = await laterContext.newPage();
    await laterPage.goto(path);
    await expect(laterPage.locator('.board')).toBeVisible();
    await expect(laterPage.locator('.board')).toBeInViewport();
    await expectColourStatus(laterPage, 10, 4, 'Normal');
    const afterPopCells = colourCellsFromRows(AFTER_RED_POP_ROWS);
    await clickColourCell(laterPage, afterPopCells, 90);
    const laterMove = laterPage.waitForResponse((response) => response.url().includes('/moves'));
    await clickColourCell(laterPage, afterPopCells, 91);
    expect((await laterMove).status()).toBe(200);
    expect(readColourSaveState(saveId)).toMatchObject({ score: 20, tilesLeft: 2 });
    await clearSlot(laterPage, 'colour-game', 1);
  } finally {
    await laterContext.close();
  }
});
