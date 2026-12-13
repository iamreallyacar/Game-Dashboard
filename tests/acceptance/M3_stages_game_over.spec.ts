import { expect, test, type Page } from '@playwright/test';
import { findValidPair } from '../../packages/number-game/src/find-pair.js';
import {
  clearSlot,
  createPlayer,
  resetGameData,
  startNumberGame,
  uniquePlayerId,
} from './m2-helpers.js';
import { openSeededNumberGame, readNumberBoard } from './m3-helpers.js';

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5_000);
});

test.afterEach(() => {
  resetGameData();
});

function slotCard(page: Page, slotNumber: number) {
  return page.locator('li.slot', {
    has: page.getByRole('heading', { name: `Slot ${String(slotNumber)}`, exact: true }),
  });
}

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

test('REQ_14_1_REQ_14_2_clearing_stage_one_adds_the_bonus_and_starts_stage_two', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Cleo');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['11........'], { playerId, stage: 1, score: 0 });
  await clickIndexes(page, [0, 1]);
  await expect(page.locator('.status-bar dd').nth(1)).toHaveText('2');
  await expect(page.locator('.status-bar dd').first()).toHaveText('560');
  await expect(page.locator('.board button.cell')).toHaveCount(100);
  await expect(page.getByRole('heading', { name: 'Game over' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Add Numbers \(5 left\)$/ })).toBeVisible();
});

test('REQ_14_3_clearing_stage_four_adds_two_thousand', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Dara');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['11........'], { playerId, stage: 4, score: 0 });
  await clickIndexes(page, [0, 1]);
  await expect(page.locator('.status-bar dd').nth(1)).toHaveText('5');
  await expect(page.locator('.status-bar dd').first()).toHaveText('2060');
});

test('REQ_14_9_clearing_stage_seven_adds_three_thousand_five_hundred', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Eli');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['11........'], { playerId, stage: 7, score: 0 });
  await clickIndexes(page, [0, 1]);
  await expect(page.locator('.status-bar dd').nth(1)).toHaveText('8');
  await expect(page.locator('.status-bar dd').first()).toHaveText('3560');
});

test('REQ_14_10_clearing_stage_twelve_starts_stage_thirteen', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Flo');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['11........'], { playerId, stage: 12, score: 0 });
  await clickIndexes(page, [0, 1]);
  await expect(page.locator('.status-bar dd').nth(1)).toHaveText('13');
  await expect(page.locator('.status-bar dd').first()).toHaveText('6060');
  await expect(page.getByRole('heading', { name: 'Game over' })).toHaveCount(0);
});

test('REQ_14_4_a_game_in_progress_shows_its_stage_and_score', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Gia');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['1........1', '4..4....1.'], {
    playerId,
    stage: 4,
    score: 1250,
  });
  await expect(page.getByText('Score', { exact: true })).toBeVisible();
  await expect(page.getByText('Stage', { exact: true })).toBeVisible();
  await expect(page.locator('.status-bar dd').nth(0)).toHaveText('1250');
  await expect(page.locator('.status-bar dd').nth(1)).toHaveText('4');
  await expect(page.locator('.status-bar dd').nth(2)).toHaveText('Normal');
});

test('REQ_14_5_REQ_14_11_REQ_14_12_a_stuck_board_suggests_only_available_actions_and_fits_viewport', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Hana');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['1212121212', '3434343434'], {
    slotNumber: 1,
    saveId: '11111111-1111-4111-8111-111111111111',
    playerId,
    addNumbersLeft: 2,
    reshuffleLeft: 1,
  });
  await expect(
    page.getByText('No pairs can see each other. Press Add Numbers or Reshuffle.'),
  ).toBeVisible();
  const scrollMetrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollMetrics.scrollWidth).toBeLessThanOrEqual(scrollMetrics.innerWidth + 1);

  await openSeededNumberGame(page, ['1212121212', '3434343434'], {
    slotNumber: 2,
    saveId: '22222222-2222-4222-8222-222222222222',
    playerId,
    addNumbersLeft: 0,
    reshuffleLeft: 1,
  });
  await expect(page.getByText('No pairs can see each other. Press Reshuffle.')).toBeVisible();

  await openSeededNumberGame(page, ['1212121212', '3434343434'], {
    slotNumber: 3,
    saveId: '33333333-3333-4333-8333-333333333333',
    playerId,
    addNumbersLeft: 2,
    reshuffleLeft: 0,
  });
  await expect(page.getByText('No pairs can see each other. Press Add Numbers.')).toBeVisible();
});

test('REQ_14_6_REQ_14_7_SYS_9_a_stuck_number_game_records_one_result_frees_the_slot_and_lists_it', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Ivy');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['11........', '23........'], {
    playerId,
    score: 120,
    stage: 3,
    addNumbersLeft: 0,
  });
  const saved = page.waitForResponse(
    (response) => response.url().includes('/moves') && response.ok(),
  );
  await clickIndexes(page, [0, 1]);
  await saved;
  await expect(page.getByRole('heading', { name: 'Game over' })).toBeVisible();
  await expect(page.getByText('Final score 180 on stage 3')).toBeVisible();
  await expect(page.getByRole('link', { name: 'New Game' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Dashboard', exact: true })).toBeVisible();

  await page.goto('/games/number-game');
  await expect(slotCard(page, 1).getByText('Empty')).toBeVisible();
  const rows = page.locator('tbody tr');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText(playerId);
  await expect(rows.first()).toContainText('180');
  await expect(rows.first()).toContainText('Stage 3');
  await expect(rows.first()).toContainText('Normal');
  await page.getByLabel('Personal bests of').selectOption(playerId);
  const bests = page.locator('.personal-bests li');
  await expect(bests).toHaveCount(1);
  await expect(bests.first()).toContainText('Normal');
  await expect(bests.first()).toContainText('180');
});

test('REQ_14_8_an_unfinished_number_game_stays_in_its_slot_and_can_be_continued', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Jon');
  await createPlayer(page, playerId);
  const slotNumber = 1;
  await clearSlot(page, 'number-game', slotNumber);
  const started = await startNumberGame(page, playerId, slotNumber);
  await page.goto(`/games/number-game/slots/${String(slotNumber)}/saves/${started.saveId}`);
  const board = await readNumberBoard(page);
  const pair = findValidPair(board.cells, 10);
  if (pair === null) {
    throw new Error('A started board must hold a visible pair');
  }
  const saved = page.waitForResponse(
    (response) => response.url().includes('/moves') && response.ok(),
  );
  await clickIndexes(page, [pair.firstIndex, pair.secondIndex]);
  await saved;

  await page.goto('/games/number-game');
  await expect(slotCard(page, slotNumber).getByText(playerId, { exact: true })).toBeVisible();
  await slotCard(page, slotNumber).getByRole('button', { name: 'Continue' }).click();
  await expect(page.locator('.status-bar dd').first()).toHaveText('10');
  await expect(page.locator('.board button.cell').first()).toBeVisible();
});
