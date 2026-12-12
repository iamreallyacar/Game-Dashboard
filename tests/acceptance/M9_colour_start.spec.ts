import { expect, test, type Page } from '@playwright/test';
import { createPlayer, resetGameData, uniquePlayerId } from './m2-helpers.js';
import { COLOUR_SAVE_ID, clearColourSlot, seedColourSave } from './m9-helpers.js';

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

async function tileLabels(page: Page): Promise<(string | null)[]> {
  return page
    .locator('.board button')
    .evaluateAll((tiles) => tiles.map((tile) => tile.getAttribute('aria-label')));
}

test('REQ_2_1_REQ_3_2_REQ_3_7_REQ_3_9_SYS_2_SYS_3_starts_a_hard_colour_game_for_a_shared_player', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Colo');
  await createPlayer(page, playerId);
  clearColourSlot(1);

  await page.goto('/games/colour-game');
  await expect(page.getByText(/No finished games yet/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Save slots' })).toBeInViewport();
  await expect(page.getByRole('heading', { name: /^Slot \d+$/ })).toHaveCount(10);
  const newGame = page.getByRole('button', { name: 'New Game' }).first();
  await newGame.scrollIntoViewIfNeeded();
  await expect(newGame).toBeInViewport();
  await newGame.click();

  await expect(page.getByRole('heading', { name: 'Pick your player ID' })).toBeInViewport();
  await page.getByRole('button', { name: playerId }).click();
  await expect(page.getByText('Difficulty')).toBeVisible();
  const hard = page.getByRole('radio', { name: /Hard/ });
  await expect(hard).toBeInViewport();
  await hard.check();
  const start = page.getByRole('button', { name: 'Start game' });
  await expect(start).toBeInViewport();
  await start.click();

  await expect(page).toHaveURL(/\/games\/colour-game\/slots\/1\/saves\/[0-9a-f-]+$/);
  await expect(page.getByText(new RegExp(`played by ${playerId}`))).toBeVisible();
  const fields = page.locator('.status-bar dd');
  await expect(fields.nth(0)).toHaveText('0');
  await expect(fields.nth(1)).toHaveText('100');
  await expect(fields.nth(2)).toHaveText('Hard');
  await expect(page.locator('.board button')).toHaveCount(100);
  await expect(page.locator('.colour-legend li')).toHaveCount(5);
  await expect(page.locator('.board')).toBeInViewport();

  await page.goto('/games/colour-game');
  const slot = slotCard(page, 1);
  await slot.scrollIntoViewIfNeeded();
  await expect(slot).toBeInViewport();
  await expect(slot.getByText(playerId, { exact: true })).toBeVisible();
  await expect(slot.getByText('0', { exact: true })).toBeVisible();
  await expect(slot.getByText('Tiles left')).toBeVisible();
  await expect(slot.getByText('100', { exact: true })).toBeVisible();
  await expect(slot.getByText('Hard', { exact: true })).toBeVisible();
  await expect(slot.getByText('Last played')).toBeVisible();
});

test('REQ_3_8_SYS_3_SYS_8_lists_the_colour_save_summary_with_tiles_left_and_difficulty', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Faye');
  await createPlayer(page, playerId);
  clearColourSlot(1);
  clearColourSlot(2);
  seedColourSave(1, playerId, { score: 1450, difficulty: 'normal' });

  await page.goto('/games/colour-game');
  const firstSlot = slotCard(page, 1);
  await firstSlot.scrollIntoViewIfNeeded();
  await expect(firstSlot).toBeInViewport();
  await expect(firstSlot.getByText(playerId, { exact: true })).toBeVisible();
  await expect(firstSlot.getByText('1450', { exact: true })).toBeVisible();
  await expect(firstSlot.getByText('Tiles left')).toBeVisible();
  await expect(firstSlot.getByText('100', { exact: true })).toBeVisible();
  await expect(firstSlot.getByText('Normal', { exact: true })).toBeVisible();
  await expect(firstSlot.getByText('Last played')).toBeVisible();
  await expect(firstSlot.getByText(/12\/3\/2026/)).toBeVisible();
  await expect(slotCard(page, 2).getByText('Empty')).toBeVisible();
});

test('REQ_4_5_SYS_4_SYS_36_opens_the_same_colour_board_score_tiles_left_and_difficulty_on_another_device', async ({
  page,
  browser,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Gwen');
  await createPlayer(page, playerId);
  clearColourSlot(1);
  seedColourSave(1, playerId, { score: 1450, difficulty: 'normal' });
  const path = `/games/colour-game/slots/1/saves/${COLOUR_SAVE_ID}`;

  await page.goto(path);
  await expect(page.getByText(new RegExp(`played by ${playerId}`))).toBeVisible();
  await expect(page.locator('.status-bar dd').nth(0)).toHaveText('1450');
  await expect(page.locator('.status-bar dd').nth(1)).toHaveText('100');
  await expect(page.locator('.status-bar dd').nth(2)).toHaveText('Normal');
  await expect(
    page.getByRole('button', { name: 'Red filled circle, row 1 column 1', exact: true }),
  ).toBeVisible();
  const labels = await tileLabels(page);
  expect(labels).toHaveLength(100);

  const origin = new URL(page.url()).origin;
  const otherDevice = await browser.newContext({
    baseURL: origin,
    viewport: { width: 1280, height: 800 },
  });
  try {
    const otherPage = await otherDevice.newPage();
    await otherPage.goto(path);
    await expect(otherPage.locator('.status-bar dd').nth(0)).toHaveText('1450');
    await expect(otherPage.locator('.status-bar dd').nth(1)).toHaveText('100');
    await expect(otherPage.locator('.status-bar dd').nth(2)).toHaveText('Normal');
    expect(await tileLabels(otherPage)).toEqual(labels);
  } finally {
    await otherDevice.close();
  }
});

test('REQ_7_1_SYS_28_deleting_a_colour_save_empties_only_that_slot', async ({ page }, testInfo) => {
  const sam = uniquePlayerId(testInfo, 'Hana');
  const alex = uniquePlayerId(testInfo, 'Ivan');
  await createPlayer(page, sam);
  await createPlayer(page, alex);
  clearColourSlot(1);
  clearColourSlot(2);
  seedColourSave(1, sam, { saveId: COLOUR_SAVE_ID });
  seedColourSave(2, alex, { saveId: '523e4567-e89b-12d3-a456-426614174000' });

  await page.goto('/games/colour-game');
  const firstSlot = slotCard(page, 1);
  await firstSlot.scrollIntoViewIfNeeded();
  page.once('dialog', (dialog) => {
    void dialog.accept();
  });
  await firstSlot.getByRole('button', { name: 'Delete' }).click();
  await expect(firstSlot.getByText('Empty')).toBeVisible();
  const secondSlot = slotCard(page, 2);
  await secondSlot.scrollIntoViewIfNeeded();
  await expect(secondSlot.getByText(alex, { exact: true })).toBeVisible();
  await expect(secondSlot.getByRole('button', { name: 'Continue' })).toBeVisible();
});
