import { expect, test, type Page } from '@playwright/test';
import { createPlayer, resetGameData, uniquePlayerId } from './m2-helpers.js';
import {
  audioStarts,
  installAudioRecorder,
  openSeededNumberGame,
  readNumberBoard,
  waitForMoreAudioStarts,
} from './m3-helpers.js';

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5_000);
});

test.afterEach(() => {
  resetGameData();
});

async function clickIndexes(page: Page, indexes: readonly number[]) {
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

test('REQ_15_1_SYS_16_a_cleared_pair_shows_bursts_and_floating_points_over_the_second_cell', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Kai');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['1........1', '2........2', '.3..7....1'], { playerId });
  await clickIndexes(page, [21, 24]);
  await expect(page.locator('.over-cell.burst')).toHaveCount(2);
  const points = page.locator('.over-cell', { has: page.locator('.points') });
  await expect(points.locator('.points')).toHaveText('+10');
  await expect(points).toHaveAttribute('style', /--row:\s*2/);
  await expect(points).toHaveAttribute('style', /--column:\s*4/);
  await expect(page.locator('.status-bar dd').first()).toHaveText('10');
});

test('REQ_15_2_SYS_16_a_pair_clear_that_removes_one_row_scores_sixty_and_shows_sixty', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Lena');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['11........', '2.........'], { playerId });
  await clickIndexes(page, [0, 1]);
  await expect(page.locator('.status-bar dd').first()).toHaveText('60');
  await expect(page.locator('.points')).toHaveText('+60');
});

test('REQ_15_3_SYS_16_cheer_words_appear_beside_the_points_larger_and_for_two_seconds', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Moe');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['11........'], { playerId });
  await clickIndexes(page, [0, 1]);
  const cheer = page.locator('.cheer-words');
  await expect(cheer).toBeVisible();
  expect((await cheer.textContent())?.trim().length ?? 0).toBeGreaterThan(0);
  const sizes = await page.evaluate(() => {
    const cheerWords = document.querySelector('.cheer-words');
    const points = document.querySelector('.points');
    if (cheerWords === null || points === null) {
      throw new Error('A cheer and its points must be on screen');
    }
    return {
      cheerFont: parseFloat(getComputedStyle(cheerWords).fontSize),
      pointsFont: parseFloat(getComputedStyle(points).fontSize),
      duration: getComputedStyle(cheerWords).animationDuration,
    };
  });
  expect(sizes.cheerFont).toBeGreaterThan(sizes.pointsFont);
  expect(['2s', '2000ms']).toContain(sizes.duration);
});

test('REQ_15_4_SYS_16_select_a_wrong_match_add_numbers_and_a_hint_each_start_a_sound', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Nia');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);
  await openSeededNumberGame(page, ['3.6.....1.', '1234567891'], { playerId });

  let count = (await audioStarts(page)).length;
  const first = page.getByRole('button', { name: 'Row 1, column 1: 3', exact: true });
  await first.click();
  await waitForMoreAudioStarts(page, count);
  count = (await audioStarts(page)).length;

  await page.getByRole('button', { name: 'Row 1, column 3: 6', exact: true }).click();
  await waitForMoreAudioStarts(page, count);
  count = (await audioStarts(page)).length;

  await page.getByRole('button', { name: /^Add Numbers \(5 left\)$/ }).click();
  await waitForMoreAudioStarts(page, count);
  count = (await audioStarts(page)).length;

  await page.getByRole('button', { name: /^Hint \(3 left\)$/ }).click();
  await waitForMoreAudioStarts(page, count);
});

test('REQ_15_5_SYS_16_a_cleared_pair_plays_a_cheer_clip', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Ola');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);
  await openSeededNumberGame(page, ['11........'], { playerId });
  const before = (await audioStarts(page)).length;
  await clickIndexes(page, [0, 1]);
  await waitForMoreAudioStarts(page, before);
  const started = (await audioStarts(page)).slice(before);
  expect(started).toContain('clip');
});

test('REQ_15_6_SYS_16_a_wrong_match_plays_a_clip', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Pia');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);
  await openSeededNumberGame(page, ['3.6.....1.'], { playerId });
  const before = (await audioStarts(page)).length;
  await clickIndexes(page, [0, 2]);
  await waitForMoreAudioStarts(page, before);
  expect((await audioStarts(page)).slice(before)).toContain('clip');
});

test('REQ_15_7_SYS_16_a_move_that_ends_the_game_plays_only_the_game_over_clip', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Quin');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);
  await openSeededNumberGame(page, ['11........', '23........'], {
    playerId,
    addNumbersLeft: 0,
  });
  await page.getByRole('button', { name: 'Row 1, column 1: 1', exact: true }).click();
  const before = (await audioStarts(page)).length;
  await page.getByRole('button', { name: 'Row 1, column 2: 1', exact: true }).click();
  await waitForMoreAudioStarts(page, before);
  const started = (await audioStarts(page)).slice(before);
  expect(started).toContain('clip');
  expect(started).not.toContain('tone');
});

test('REQ_15_9_SYS_16_a_stage_clear_plays_bells_over_a_cheer', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Rae');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);
  await openSeededNumberGame(page, ['11........'], { playerId });
  const before = (await audioStarts(page)).length;
  await clickIndexes(page, [0, 1]);
  await waitForMoreAudioStarts(page, before);
  const started = (await audioStarts(page)).slice(before);
  expect(started).toContain('tone');
  expect(started).toContain('clip');
});

test('REQ_15_10_SYS_16_a_pair_clear_that_removes_two_rows_scores_one_hundred_and_ten', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Sami');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['3.........', '7.........', '1.........'], { playerId });
  await clickIndexes(page, [0, 10]);
  await expect(page.locator('.status-bar dd').first()).toHaveText('110');
  await expect(page.locator('.points')).toHaveText('+110');
});
