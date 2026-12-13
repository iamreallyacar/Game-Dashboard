import { expect, test, type Page } from '@playwright/test';
import { dragFirstShapeToBoard, seedBlockSave } from './block-game-helpers.js';
import {
  clearSlot,
  createPlayer,
  firstEmptySlot,
  openPlayPage,
  resetGameData,
  uniquePlayerId,
} from './dashboard-helpers.js';
import { clickPair, numberBoardLabels, pairOf, startNumberGame } from './number-game-helpers.js';

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5_000);
});

test.afterEach(() => {
  resetGameData();
});

async function scoreOf(page: Page): Promise<string> {
  return (await page.locator('.status-bar dd').first().textContent()) ?? '';
}

test('REQ_5_1_a_number_game_move_is_saved_without_a_save_action', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Uma');
  await createPlayer(page, playerId);
  const slotNumber = await firstEmptySlot(page, 'number-game');
  const started = await startNumberGame(page, playerId, slotNumber);
  await openPlayPage(page, 'number-game', slotNumber, started.saveId);
  const before = await scoreOf(page);

  const requestPromise = page.waitForRequest(
    (request) => request.url().includes('/moves') && request.method() === 'POST',
  );
  const responsePromise = page.waitForResponse(
    (response) => response.url().includes('/moves') && response.ok(),
  );
  await clickPair(page, started.state, pairOf(started.state));
  const moveRequest = await requestPromise;
  expect(moveRequest.postDataJSON()).toMatchObject({ moveNumber: 0 });
  await responsePromise;
  const after = await scoreOf(page);
  const afterBoard = await numberBoardLabels(page);
  expect(after).not.toBe(before);
  await expect(page.getByRole('button', { name: /^save$/i })).toHaveCount(0);

  await page.reload();
  await expect(page.locator('.status-bar dd').first()).toHaveText(after);
  expect(await numberBoardLabels(page)).toEqual(afterBoard);
  await clearSlot(page, 'number-game', slotNumber);
});

test('REQ_5_2_a_block_game_placement_is_saved_without_a_save_action', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Vik');
  await createPlayer(page, playerId);
  const slotNumber = await firstEmptySlot(page, 'block-game');
  const saveId = seedBlockSave(slotNumber, playerId, {
    saveId: '323e4567-e89b-12d3-a456-426614174000',
    score: 0,
    linesCleared: 0,
    slots: ['single', 'single', 'single'],
  });
  await openPlayPage(page, 'block-game', slotNumber, saveId);

  const requestPromise = page.waitForRequest(
    (request) => request.url().includes('/moves') && request.method() === 'POST',
  );
  const responsePromise = page.waitForResponse(
    (response) => response.url().includes('/moves') && response.ok(),
  );
  await dragFirstShapeToBoard(page);
  const moveRequest = await requestPromise;
  expect(moveRequest.postDataJSON()).toMatchObject({
    move: { type: 'place-shape', slotIndex: 0 },
    moveNumber: 0,
  });
  await responsePromise;
  expect(await scoreOf(page)).toBe('1');

  await page.reload();
  expect(await scoreOf(page)).toBe('1');
  await expect(page.locator('li.slot').nth(0)).toHaveAttribute('aria-label', /empty/);
  await expect(page.locator('li.slot').nth(1)).toHaveAttribute('aria-label', /1 block/);
  await expect(page.locator('li.slot').nth(2)).toHaveAttribute('aria-label', /1 block/);
  await clearSlot(page, 'block-game', slotNumber);
});

test('REQ_5_3_REQ_5_4_a_failed_save_is_reported_retried_and_cleared_when_it_succeeds', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Wen');
  await createPlayer(page, playerId);
  const slotNumber = await firstEmptySlot(page, 'number-game');
  const started = await startNumberGame(page, playerId, slotNumber);
  await openPlayPage(page, 'number-game', slotNumber, started.saveId);

  await page.route('**/moves', (route) => route.abort());
  await clickPair(page, started.state, pairOf(started.state));
  await expect(page.getByText(/Your last move could not be saved:/)).toBeVisible();
  await expect(page.getByText(/Trying again. Keep this page open/)).toBeVisible();
  await expect(page.getByRole('button', { name: /reload/i })).toHaveCount(0);

  await page.unroute('**/moves');
  await expect(page.getByText(/Your last move could not be saved:/)).toBeHidden({
    timeout: 10_000,
  });
  await clearSlot(page, 'number-game', slotNumber);
});

test('REQ_6_1_and_REQ_6_2_the_earlier_device_is_refused_and_stays_refused', async ({
  page,
  browser,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Xena');
  await createPlayer(page, playerId);
  const slotNumber = await firstEmptySlot(page, 'number-game');
  const started = await startNumberGame(page, playerId, slotNumber);
  await openPlayPage(page, 'number-game', slotNumber, started.saveId);

  const laptopContext = await browser.newContext();
  const laptop = await laptopContext.newPage();
  try {
    await openPlayPage(laptop, 'number-game', slotNumber, started.saveId);
    await clickPair(page, started.state, pairOf(started.state));
    await expect(page.getByText(/opened on another device/)).toBeVisible();

    let moveRequests = 0;
    page.on('request', (request) => {
      if (request.url().includes('/moves')) {
        moveRequests += 1;
      }
    });
    await expect(page.locator('[inert]')).toBeVisible();
    await page.waitForTimeout(1_000);
    expect(moveRequests).toBe(0);
    await expect(page.getByText(/opened on another device/)).toBeVisible();
  } finally {
    await laptopContext.close();
    await clearSlot(page, 'number-game', slotNumber);
  }
});

test('REQ_6_3_the_phone_can_take_the_save_back_and_then_the_laptop_is_refused', async ({
  page,
  browser,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Yuri');
  await createPlayer(page, playerId);
  const slotNumber = await firstEmptySlot(page, 'number-game');
  const started = await startNumberGame(page, playerId, slotNumber);
  await openPlayPage(page, 'number-game', slotNumber, started.saveId);

  const laptopContext = await browser.newContext();
  const laptop = await laptopContext.newPage();
  try {
    await openPlayPage(laptop, 'number-game', slotNumber, started.saveId);
    await page.reload();
    await clickPair(laptop, started.state, pairOf(started.state));
    await expect(laptop.getByText(/opened on another device/)).toBeVisible();
  } finally {
    await laptopContext.close();
    await clearSlot(page, 'number-game', slotNumber);
  }
});

test('REQ_6_4_opening_the_slot_list_leaves_the_save_with_its_device', async ({
  page,
  browser,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Zara');
  await createPlayer(page, playerId);
  const slotNumber = await firstEmptySlot(page, 'number-game');
  const started = await startNumberGame(page, playerId, slotNumber);
  await openPlayPage(page, 'number-game', slotNumber, started.saveId);

  const laptopContext = await browser.newContext();
  const laptop = await laptopContext.newPage();
  try {
    await laptop.goto('/games/number-game');
    await expect(
      laptop.getByRole('heading', { name: `Slot ${String(slotNumber)}`, exact: true }),
    ).toBeVisible();
    const responsePromise = page.waitForResponse(
      (response) => response.url().includes('/moves') && response.status() === 200,
    );
    await clickPair(page, started.state, pairOf(started.state));
    await responsePromise;
    await expect(page.getByText(/opened on another device/)).toHaveCount(0);
  } finally {
    await laptopContext.close();
    await clearSlot(page, 'number-game', slotNumber);
  }
});
