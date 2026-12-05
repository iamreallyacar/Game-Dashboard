import { expect, test } from '@playwright/test';
import { clearSlot, createPlayer, resetGameData, uniquePlayerId } from './m2-helpers.js';
import {
  boardDigits,
  boardHasVisiblePair,
  openSeededNumberGame,
  readNumberBoard,
  startAndOpenNumberGame,
  visiblePairCount,
} from './m3-helpers.js';

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5_000);
});

test.afterEach(() => {
  resetGameData();
});

async function clickIndexes(page: import('@playwright/test').Page, indexes: readonly number[]) {
  const board = await readNumberBoard(page);
  for (const index of indexes) {
    const digit = board.cells[index];
    if (digit === null || digit === undefined) {
      throw new Error(`Cell ${String(index)} is empty and cannot be clicked`);
    }
    await page
      .getByRole('button', {
        name: `Row ${String(Math.floor(index / 10) + 1)}, column ${String((index % 10) + 1)}: ${String(digit)}`,
        exact: true,
      })
      .click();
  }
}

test('REQ_12_1_clearing_the_last_numbers_of_a_row_removes_it_and_moves_the_rows_below_up', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Pia');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['11........', '2.........'], { playerId });
  await clickIndexes(page, [0, 1]);
  await expect(page.locator('.status-bar dd').first()).toHaveText('60');
  await expect(page.getByRole('button', { name: 'Row 1, column 1: 2', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Row 2, column 1: 2', exact: true })).toHaveCount(
    0,
  );
});

test('REQ_12_2_a_partly_filled_row_keeps_its_numbers_in_their_columns', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Quin');
  await createPlayer(page, playerId);
  await openSeededNumberGame(
    page,
    ['1.........', '2.........', '12.......9', '1.........', '3..7....1.'],
    { playerId },
  );
  await clickIndexes(page, [40, 43]);
  await expect(page.locator('.status-bar dd').first()).toHaveText('10');
  await expect(page.getByRole('button', { name: 'Row 3, column 1: 1', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Row 3, column 2: 2', exact: true })).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Row 3, column 10: 9', exact: true }),
  ).toBeVisible();
});

test('REQ_12_3_add_numbers_places_ten_numbers_after_the_last_number_and_spends_one_use', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Rae');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['1234567891', '2345678912'], {
    playerId,
    addNumbersLeft: 5,
  });
  const before = await readNumberBoard(page);
  await page.getByRole('button', { name: /^Add Numbers \(5 left\)$/ }).click();
  await expect(page.getByRole('button', { name: /^Add Numbers \(4 left\)$/ })).toBeVisible();
  await expect(page.locator('.board button.cell')).toHaveCount(30);
  const after = await readNumberBoard(page);
  expect(after.rows).toBe(3);
  expect(after.cells.slice(0, 20)).toEqual(before.cells);
  expect(after.cells.slice(20).filter((cell) => cell !== null)).toHaveLength(10);
  await expect(page.locator('.status-bar dd').first()).toHaveText('0');
});

test('REQ_12_4_add_numbers_is_disabled_with_no_uses_left_and_the_board_does_not_change', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Sami');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['1234567891', '2345678912'], {
    playerId,
    addNumbersLeft: 0,
  });
  const addNumbers = page.getByRole('button', { name: /^Add Numbers \(0 left\)$/ });
  await expect(addNumbers).toBeDisabled();
  await expect(page.locator('.board button.cell')).toHaveCount(20);
  await expect(page.locator('.status-bar dd').first()).toHaveText('0');
});

test('REQ_12_5_add_numbers_adds_only_numbers_still_on_the_board', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Tara');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['1245678912', '1245678912'], { playerId });
  const before = await readNumberBoard(page);
  await page.getByRole('button', { name: /^Add Numbers \(5 left\)$/ }).click();
  await expect(page.getByRole('button', { name: /^Add Numbers \(4 left\)$/ })).toBeVisible();
  const after = await readNumberBoard(page);
  const added = after.cells.slice(20).filter((cell) => cell !== null);
  expect(added.length).toBeGreaterThan(0);
  expect(added).not.toContain(3);
  const digitsBefore = new Set(before.cells.filter((cell) => cell !== null));
  expect(added.every((digit) => digitsBefore.has(digit))).toBe(true);
});

test('REQ_12_6_add_numbers_leaves_a_visible_pair_on_a_stuck_board', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Uma');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['1212121212', '3434343434'], {
    playerId,
    addNumbersLeft: 1,
  });
  await expect(page.getByText('No pairs can see each other. Press Add Numbers.')).toBeVisible();
  await page.getByRole('button', { name: /^Add Numbers \(1 left\)$/ }).click();
  await expect(page.getByRole('button', { name: /^Add Numbers \(0 left\)$/ })).toBeVisible();
  await expect.poll(() => boardHasVisiblePair(page)).toBe(true);
});

test('REQ_12_8_add_numbers_past_the_last_row_adds_scrollable_rows_below_the_board', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Vik');
  await createPlayer(page, playerId);
  const rows = Array<string>(10).fill('1234567891');
  await openSeededNumberGame(page, rows, { playerId });
  await page.getByRole('button', { name: /^Add Numbers \(5 left\)$/ }).click();
  await expect(page.locator('.board button.cell')).toHaveCount(150);
  const below = page.getByRole('button', { name: /^Row 11, column 1: \d$/ });
  await below.scrollIntoViewIfNeeded();
  await expect(below).toBeVisible();
});

test('REQ_13_1_a_new_number_game_offers_easy_normal_and_hard', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Wen');
  await createPlayer(page, playerId);
  await clearSlot(page, 'number-game', 1);
  await page.goto('/games/number-game');
  await page.getByRole('button', { name: 'New Game' }).first().click();
  await page.getByRole('button', { name: playerId, exact: true }).click();
  await expect(page.getByRole('radio', { name: /^Easy/ })).toBeVisible();
  await expect(page.getByRole('radio', { name: /^Normal/ })).toBeVisible();
  await expect(page.getByRole('radio', { name: /^Hard/ })).toBeVisible();
  await page.getByRole('button', { name: 'Back to save slots' }).click();
});

test('REQ_13_2_easy_starts_with_eight_add_numbers_unlimited_hints_and_five_or_six_pairs', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Xena');
  await createPlayer(page, playerId);
  const slotNumber = 1;
  await clearSlot(page, 'number-game', slotNumber);
  await startAndOpenNumberGame(page, playerId, slotNumber, 'easy');
  await expect(page.getByRole('button', { name: /^Add Numbers \(8 left\)$/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Hint \(unlimited\)$/ })).toBeVisible();
  const pairs = await visiblePairCount(page);
  expect(pairs).toBeGreaterThanOrEqual(5);
  expect(pairs).toBeLessThanOrEqual(6);
});

test('REQ_13_3_normal_starts_with_five_add_numbers_three_hints_and_three_or_four_pairs', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Yuri');
  await createPlayer(page, playerId);
  const slotNumber = 1;
  await clearSlot(page, 'number-game', slotNumber);
  await startAndOpenNumberGame(page, playerId, slotNumber, 'normal');
  await expect(page.getByRole('button', { name: /^Add Numbers \(5 left\)$/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Hint \(3 left\)$/ })).toBeVisible();
  const pairs = await visiblePairCount(page);
  expect(pairs).toBeGreaterThanOrEqual(3);
  expect(pairs).toBeLessThanOrEqual(4);
});

test('REQ_13_4_hard_starts_with_three_add_numbers_no_hint_control_and_one_or_two_pairs', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Zara');
  await createPlayer(page, playerId);
  const slotNumber = 1;
  await clearSlot(page, 'number-game', slotNumber);
  await startAndOpenNumberGame(page, playerId, slotNumber, 'hard');
  await expect(page.getByRole('button', { name: /^Add Numbers \(3 left\)$/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Hint/ })).toHaveCount(0);
  const pairs = await visiblePairCount(page);
  expect(pairs).toBeGreaterThanOrEqual(1);
  expect(pairs).toBeLessThanOrEqual(2);
});

test('REQ_13_5_a_hint_highlights_one_visible_pair_and_spends_one_hint', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Abe');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['55........'], { playerId });
  await page.getByRole('button', { name: /^Hint \(3 left\)$/ }).click();
  await expect(page.getByRole('button', { name: /^Hint \(2 left\)$/ })).toBeVisible();
  await expect(page.locator('.hinted')).toHaveCount(2);
  await expect(page.locator('.status-bar dd').first()).toHaveText('0');
});

test('REQ_12_7_REQ_13_6_a_new_stage_restores_the_full_add_numbers_and_hint_counts', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Bea');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['11........'], { playerId });
  await clickIndexes(page, [0, 1]);
  await expect(page.locator('.status-bar dd').nth(1)).toHaveText('2');
  await expect(page.getByRole('button', { name: /^Add Numbers \(5 left\)$/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Hint \(3 left\)$/ })).toBeVisible();
  expect((await boardDigits(page)).length).toBe(100);
});
