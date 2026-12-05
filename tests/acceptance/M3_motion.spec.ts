import { expect, test, type Page } from '@playwright/test';
import { createPlayer, resetGameData, uniquePlayerId } from './m2-helpers.js';
import { openSeededNumberGame, readNumberBoard } from './m3-helpers.js';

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

test('REQ_20_7_SYS_24_a_cleared_pair_keeps_a_static_highlight_and_its_points_under_reduced_motion', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Tess');
  await createPlayer(page, playerId);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSeededNumberGame(page, ['11......1.'], { playerId });
  await clickIndexes(page, [0, 1]);
  await expect(page.locator('.static-highlight')).toHaveCount(2);
  await expect(page.locator('.over-cell.burst')).toHaveCount(0);
  await expect(page.locator('.points')).toHaveText('+10');
  await expect(page.locator('.cheer-words')).toBeVisible();
  const animations = await page.evaluate(() => {
    const points = document.querySelector('.points');
    const cheerWords = document.querySelector('.cheer-words');
    if (points === null || cheerWords === null) {
      throw new Error('The points and cheer words must be on screen');
    }
    return {
      points: getComputedStyle(points).animationName,
      cheer: getComputedStyle(cheerWords).animationName,
    };
  });
  expect(animations.points).toContain('fade');
  expect(animations.points).not.toContain('up');
  expect(animations.cheer).toContain('fade');
  expect(animations.cheer).not.toContain('up');
});

test('REQ_20_7_SYS_24_a_refused_match_stays_clear_and_playable_under_reduced_motion', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Uli');
  await createPlayer(page, playerId);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSeededNumberGame(page, ['3..6....1.'], { playerId });
  await clickIndexes(page, [0, 3]);
  await expect(page.locator('.rejected')).toHaveCount(2);
  await expect(page.getByText('Those numbers are not equal and do not add up to 10')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Row 1, column 1: 3', exact: true })).toBeEnabled();
});
