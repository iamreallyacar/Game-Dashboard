import { expect, test } from '@playwright/test';
import { clearSlot, createPlayer, resetGameData, uniquePlayerId } from './m2-helpers.js';
import {
  chooseBlockCell,
  dragBlockSlotToCell,
  openSeededBlockGame,
  selectBlockSlot,
} from './m4-helpers.js';

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5_000);
});

test.afterEach(() => {
  resetGameData();
});

const EMPTY_ROWS = Array.from({ length: 10 }, () => '..........');

test('REQ_20_7_SYS_24_a_cleared_line_keeps_a_static_highlight_and_its_points_under_reduced_motion', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Yara');
  await createPlayer(page, playerId);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSeededBlockGame(page, {
    playerId,
    saveId: 'c23e4567-e89b-12d3-a456-426614174001',
    slots: ['single', 'single', 'single'],
    rows: ['.000000000', ...EMPTY_ROWS.slice(1)],
    score: 0,
    linesCleared: 0,
  });
  await dragBlockSlotToCell(page, 0, 'single', 0, 0);
  await expect(page.locator('.static-highlight')).toHaveCount(10);
  await expect(page.locator('.flash')).toHaveCount(0);
  await expect(page.locator('.points')).toHaveText('+11');
  await expect(page.locator('.cheer-words')).toBeVisible();
  await clearSlot(page, 'block-game', 1);
});

test('REQ_20_7_SYS_24_a_refused_placement_stays_clear_and_playable_under_reduced_motion', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Zara');
  await createPlayer(page, playerId);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSeededBlockGame(page, {
    playerId,
    saveId: 'd23e4567-e89b-12d3-a456-426614174001',
    slots: ['square-2', 'single', 'single'],
    rows: ['0.........', ...EMPTY_ROWS.slice(1)],
    score: 0,
    linesCleared: 0,
  });
  await selectBlockSlot(page, 0);
  await chooseBlockCell(page, 0, 0);
  await expect(page.getByText('That shape does not fit there')).toBeVisible();
  await expect(page.locator('li.slot').nth(0)).toHaveClass(/returned/);
  await expect(page.locator('li.slot').nth(0)).toHaveClass(/static-error/);
  await expect(page.locator('.board')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Row 3, column 4', exact: true })).toBeVisible();
  await clearSlot(page, 'block-game', 1);
});
