import { expect, test, type Page } from '@playwright/test';
import { audioStarts, installAudioRecorder } from './m3-helpers.js';
import { clearSlot, createPlayer, resetGameData, uniquePlayerId } from './m2-helpers.js';
import { blockStatusValues, dragBlockSlotToCell, openSeededBlockGame } from './m4-helpers.js';

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5_000);
});

test.afterEach(() => {
  resetGameData();
});

const EMPTY_ROWS = Array.from({ length: 10 }, () => '..........');
const INVERTED_CHECKERBOARD_ROWS = Array.from({ length: 10 }, (_, row) =>
  row % 2 === 0 ? '.0.0.0.0.0' : '0.0.0.0.0.',
);

function slotCard(page: Page, slotNumber: number) {
  return page.locator('li.slot', {
    has: page.getByRole('heading', { name: `Slot ${String(slotNumber)}`, exact: true }),
  });
}

test('REQ_19_1_SYS_22_a_block_game_ends_only_when_no_remaining_shape_fits_and_shows_the_final_result', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Tara');
  await createPlayer(page, playerId);
  await openSeededBlockGame(page, {
    playerId,
    saveId: '723e4567-e89b-12d3-a456-426614174001',
    slots: ['single', 'square-2', null],
    rows: INVERTED_CHECKERBOARD_ROWS,
    score: 419,
    linesCleared: 17,
    shapesPlaced: 1,
  });
  await dragBlockSlotToCell(page, 0, 'single', 0, 0);
  await expect(page.getByRole('heading', { name: 'Game over' })).toBeVisible();
  await expect(page.getByText('Final score 420 with 17 lines cleared')).toBeVisible();
  await expect(page.getByRole('link', { name: 'New Game' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Dashboard', exact: true })).toBeVisible();
  await expect(page.locator('li.slot')).toHaveCount(0);
  await clearSlot(page, 'block-game', 1);
});

test('REQ_19_2_SYS_22_after_a_block_game_ends_its_slot_is_empty_and_one_result_is_listed', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Uma');
  await createPlayer(page, playerId);
  await openSeededBlockGame(page, {
    playerId,
    saveId: '823e4567-e89b-12d3-a456-426614174001',
    slots: ['single', 'square-2', null],
    rows: INVERTED_CHECKERBOARD_ROWS,
    score: 419,
    linesCleared: 17,
    shapesPlaced: 1,
  });
  const moved = page.waitForResponse(
    (response) => response.url().includes('/moves') && response.ok(),
  );
  await dragBlockSlotToCell(page, 0, 'single', 0, 0);
  await moved;
  await expect(page.getByRole('heading', { name: 'Game over' })).toBeVisible();

  await page.goto('/games/block-game');
  await expect(slotCard(page, 1).getByText('Empty')).toBeVisible();
  const rows = page.locator('tbody tr');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText(playerId);
  await expect(rows.first()).toContainText('420');
  await expect(rows.first()).toContainText('Lines cleared');
  await expect(rows.first()).toContainText('17');
  await expect(page.getByLabel('Show')).toHaveCount(0);
});

test('REQ_19_3_SYS_22_an_in_progress_block_game_stays_in_its_slot_and_continues_after_a_reload', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Vera');
  await createPlayer(page, playerId);
  await openSeededBlockGame(page, {
    playerId,
    saveId: '923e4567-e89b-12d3-a456-426614174001',
    slots: ['single', 'square-2', 'line-3-horizontal'],
    rows: EMPTY_ROWS,
    score: 420,
    linesCleared: 17,
  });
  expect(await blockStatusValues(page)).toEqual(['420', '0', '17']);
  await page.reload();
  await expect(page.locator('.board')).toBeVisible();
  expect(await blockStatusValues(page)).toEqual(['420', '0', '17']);
  await page.goto('/games/block-game');
  await expect(slotCard(page, 1).getByText(playerId, { exact: true })).toBeVisible();
  await expect(slotCard(page, 1).getByRole('button', { name: 'Continue' })).toBeVisible();
  await clearSlot(page, 'block-game', 1);
});

test('REQ_19_4_SYS_22_a_placement_that_ends_the_game_plays_the_game_over_sound', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Wren');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);
  await openSeededBlockGame(page, {
    playerId,
    saveId: 'a23e4567-e89b-12d3-a456-426614174001',
    slots: ['single', 'square-2', null],
    rows: INVERTED_CHECKERBOARD_ROWS,
    score: 419,
    linesCleared: 17,
    shapesPlaced: 1,
  });
  await dragBlockSlotToCell(page, 0, 'single', 0, 0);
  await expect(page.getByRole('heading', { name: 'Game over' })).toBeVisible();
  const starts = await audioStarts(page);
  expect(starts.filter((start) => start === 'clip').length).toBeGreaterThanOrEqual(1);
  await clearSlot(page, 'block-game', 1);
});

test('REQ_19_5_SYS_22_a_placement_without_a_clear_plays_the_wooden_knock', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Xena');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);
  await openSeededBlockGame(page, {
    playerId,
    saveId: 'b23e4567-e89b-12d3-a456-426614174001',
    slots: ['single', 'single', 'single'],
    rows: EMPTY_ROWS,
    score: 0,
    linesCleared: 0,
  });
  await dragBlockSlotToCell(page, 0, 'single', 0, 0);
  const starts = await audioStarts(page);
  expect(starts.filter((start) => start === 'clip').length).toBeGreaterThanOrEqual(1);
  await clearSlot(page, 'block-game', 1);
});
