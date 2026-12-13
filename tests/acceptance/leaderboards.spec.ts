import { expect, test } from '@playwright/test';
import { dragFirstShapeToBoard, seedBlockResult, seedBlockSave } from './block-game-helpers.js';
import {
  SAVE_ID,
  clearSlot,
  createPlayer,
  deleteResultsForPlayer,
  openPlayPage,
  resetGameData,
  uniquePlayerId,
} from './dashboard-helpers.js';
import { clickPair, seedNumberResultWithCategory, seedNumberSave } from './number-game-helpers.js';

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5_000);
});

test.afterEach(() => {
  resetGameData();
});

test('REQ_9_1_the_number_game_leaderboard_orders_results_with_player_score_stage_difficulty_and_date', async ({
  page,
}, testInfo) => {
  const low = uniquePlayerId(testInfo, 'Lia');
  const high = uniquePlayerId(testInfo, 'Moe');
  await createPlayer(page, low);
  await createPlayer(page, high);
  seedNumberResultWithCategory(low, 20, 'easy', '2026-01-01T00:00:00.000Z');
  seedNumberResultWithCategory(high, 50, 'hard', '2026-01-02T00:00:00.000Z');

  try {
    await page.goto('/games/number-game');
    const rows = page.locator('tbody tr');
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0)).toContainText(high);
    await expect(rows.nth(0)).toContainText('50');
    await expect(rows.nth(0)).toContainText('Stage');
    await expect(rows.nth(0)).toContainText('Hard');
    await expect(rows.nth(0)).toContainText('1/2/2026');
    await expect(rows.nth(1)).toContainText(low);
    await expect(rows.nth(1)).toContainText('20');
    await expect(rows.nth(1)).toContainText('Easy');
    await expect(rows.nth(1)).toContainText('1/1/2026');
  } finally {
    deleteResultsForPlayer(low);
    deleteResultsForPlayer(high);
  }
});

test('REQ_9_2_filtering_to_hard_leaves_only_hard_results_highest_first', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Nia');
  await createPlayer(page, playerId);
  seedNumberResultWithCategory(playerId, 20, 'easy', '2026-01-01T00:00:00.000Z');
  seedNumberResultWithCategory(playerId, 50, 'hard', '2026-01-02T00:00:00.000Z');
  seedNumberResultWithCategory(playerId, 40, 'hard', '2026-01-03T00:00:00.000Z');

  try {
    await page.goto('/games/number-game');
    await page.getByLabel('Show').selectOption('hard');
    const rows = page.locator('tbody tr');
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0)).toContainText('50');
    await expect(rows.nth(1)).toContainText('40');
    await expect(page.locator('tbody')).not.toContainText('Easy');
  } finally {
    deleteResultsForPlayer(playerId);
  }
});

test('REQ_9_3_picking_a_player_shows_their_best_score_for_each_number_game_category', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Ola');
  await createPlayer(page, playerId);
  seedNumberResultWithCategory(playerId, 10, 'easy', '2026-01-01T00:00:00.000Z');
  seedNumberResultWithCategory(playerId, 30, 'normal', '2026-01-02T00:00:00.000Z');
  seedNumberResultWithCategory(playerId, 20, 'hard', '2026-01-03T00:00:00.000Z');
  seedNumberResultWithCategory(playerId, 5, 'easy', '2026-01-04T00:00:00.000Z');

  try {
    await page.goto('/games/number-game');
    await page.getByLabel('Personal bests of').selectOption(playerId);
    const bests = page.locator('.personal-bests li');
    await expect(bests).toHaveCount(3);
    await expect(bests.nth(0)).toContainText('Easy');
    await expect(bests.nth(0)).toContainText('10');
    await expect(bests.nth(1)).toContainText('Normal');
    await expect(bests.nth(1)).toContainText('30');
    await expect(bests.nth(2)).toContainText('Hard');
    await expect(bests.nth(2)).toContainText('20');
  } finally {
    deleteResultsForPlayer(playerId);
  }
});

test('REQ_9_4_the_block_game_leaderboard_shows_lines_cleared_in_one_standard_category', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Pax');
  await createPlayer(page, playerId);
  seedBlockResult(playerId, 420, 17, '2026-01-01T00:00:00.000Z');

  try {
    await page.goto('/games/block-game');
    await expect(page.getByLabel('Show')).toHaveCount(0);
    const row = page.locator('tbody tr').first();
    await expect(row).toContainText(playerId);
    await expect(row).toContainText('420');
    await expect(row).toContainText('Lines cleared');
    await expect(row).toContainText('17');
    await expect(row).toContainText('2026');
  } finally {
    deleteResultsForPlayer(playerId);
  }
});

test('REQ_9_5_finishing_a_number_game_records_exactly_one_named_result', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Quin');
  await createPlayer(page, playerId);
  await clearSlot(page, 'number-game', 1);
  seedNumberSave(1, playerId, {
    savedId: SAVE_ID,
    score: 780,
    stage: 6,
    addNumbersLeft: 0,
    rows: ['11........', '23........'],
  });

  try {
    await page.goto('/games/number-game');
    await openPlayPage(page, 'number-game', 1, SAVE_ID);
    await clickPair(
      page,
      {
        cells: [
          1,
          1,
          null,
          null,
          null,
          null,
          null,
          null,
          null,
          null,
          2,
          3,
          null,
          null,
          null,
          null,
          null,
          null,
          null,
          null,
        ],
      },
      { firstIndex: 0, secondIndex: 1 },
    );
    await expect(page.getByText(/None of|No pairs|Final score/).first()).toBeVisible({
      timeout: 10_000,
    });

    await page.goto('/games/number-game');
    const rows = page.locator('tbody tr');
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText(playerId);
    await expect(rows.first()).toContainText('840');
    await expect(rows.first()).toContainText('Stage 6');
    await expect(rows.first()).toContainText('Normal');
    await expect(rows.first()).toContainText('2026');
  } finally {
    deleteResultsForPlayer(playerId);
    await clearSlot(page, 'number-game', 1);
  }
});

test('REQ_9_6_a_block_game_result_names_one_player_and_its_lines_cleared', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Rae');
  await createPlayer(page, playerId);
  await clearSlot(page, 'block-game', 1);
  const checkerboardRows = Array.from({ length: 10 }, (_, row) =>
    row % 2 === 0 ? '.0.0.0.0.0' : '0.0.0.0.0.',
  );
  const saveId = seedBlockSave(1, playerId, {
    saveId: SAVE_ID,
    score: 419,
    linesCleared: 17,
    slots: ['single', 'square-2', null],
    shapesPlaced: 1,
    rows: checkerboardRows,
  });

  try {
    await openPlayPage(page, 'block-game', 1, saveId);
    const responsePromise = page.waitForResponse(
      (response) => response.url().includes('/moves') && response.ok(),
    );
    await dragFirstShapeToBoard(page);
    await responsePromise;
    await expect(page.getByText(/None of your remaining shapes fits/)).toBeVisible({
      timeout: 10_000,
    });

    await page.goto('/games/block-game');
    await expect(page.getByLabel('Show')).toHaveCount(0);
    const rows = page.locator('tbody tr');
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText(playerId);
    await expect(rows.first()).toContainText('420');
    await expect(rows.first()).toContainText('Lines cleared');
    await expect(rows.first()).toContainText('17');
    await expect(rows.first()).toContainText('2026');
  } finally {
    deleteResultsForPlayer(playerId);
    await clearSlot(page, 'block-game', 1);
  }
});
