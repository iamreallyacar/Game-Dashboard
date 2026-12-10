import { expect, test } from '@playwright/test';
import {
  OTHER_SAVE_ID,
  SAVE_ID,
  clearSlot,
  resetGameData,
  createPlayer,
  firstEmptySlot,
  openPlayPage,
  seedBlockSave,
  seedNumberSave,
  startNumberGame,
  pairOf,
  clickPair,
  expectNumberBoard,
  numberBoardLabels,
  uniquePlayerId,
} from './m2-helpers.js';

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5_000);
});

function slotCard(page: import('@playwright/test').Page, slotNumber: number) {
  return page.locator('li.slot', {
    has: page.getByRole('heading', { name: `Slot ${String(slotNumber)}`, exact: true }),
  });
}

test.afterEach(() => {
  resetGameData();
});

test('REQ_3_1_a_used_slot_shows_its_summary_and_an_empty_slot_is_shown_as_empty', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Rose');
  await createPlayer(page, playerId);
  await clearSlot(page, 'number-game', 1);
  await clearSlot(page, 'number-game', 2);
  seedNumberSave(1, playerId, { score: 840, stage: 6 });

  await page.goto('/games/number-game');
  const firstSlot = slotCard(page, 1);
  await expect(page.getByRole('heading', { name: 'Slot 1', exact: true })).toBeVisible();
  await expect(firstSlot.getByText(playerId, { exact: true })).toBeVisible();
  await expect(firstSlot.getByText('840', { exact: true })).toBeVisible();
  await expect(firstSlot.getByText('6', { exact: true })).toBeVisible();
  await expect(firstSlot.getByText('Normal', { exact: true })).toBeVisible();
  await expect(firstSlot.getByText('Last played')).toBeVisible();
  await expect(firstSlot.getByText(/11\/1\/2026/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Slot 2', exact: true })).toBeVisible();
  await expect(slotCard(page, 2).getByText('Empty')).toBeVisible();
  await clearSlot(page, 'number-game', 1);
});

test('REQ_3_2_the_leaderboard_and_save_slot_list_are_shown_together', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Lena');
  await createPlayer(page, playerId);
  await clearSlot(page, 'number-game', 1);
  seedNumberSave(1, playerId);

  await page.goto('/games/number-game');
  await expect(page.getByText(/No finished games yet/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Slot 1', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'New Game' }).first()).toBeVisible();
  await clearSlot(page, 'number-game', 1);
});

test('REQ_3_3_selecting_an_empty_slot_asks_for_a_player_and_a_difficulty', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Mika');
  await createPlayer(page, playerId);
  await clearSlot(page, 'number-game', 1);

  await page.goto('/games/number-game');
  await page.getByRole('button', { name: 'New Game' }).first().click();
  await expect(page.getByRole('heading', { name: 'Pick your player ID' })).toBeInViewport();
  await expect(page.getByRole('heading', { name: 'Save slots' })).toHaveCount(0);
  await page.getByRole('button', { name: playerId }).click();
  await expect(page.getByText('Difficulty')).toBeVisible();
  await expect(page.getByRole('radio', { name: /Easy/ })).toBeVisible();
});

test('REQ_3_4_picking_a_player_and_easy_starts_a_new_number_game_in_the_slot', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Nils');
  await createPlayer(page, playerId);
  await clearSlot(page, 'number-game', 1);

  await page.goto('/games/number-game');
  await page.getByRole('button', { name: 'New Game' }).first().click();
  await page.getByRole('button', { name: playerId }).click();
  await page.getByRole('radio', { name: /Easy/ }).check();
  await page.getByRole('button', { name: 'Start game' }).click();
  await expect(page).toHaveURL(/\/games\/number-game\/slots\/1\/saves\/[0-9a-f-]+$/);
  await expect(page.getByText(new RegExp(`played by ${playerId}`))).toBeVisible();
  await expect(page.getByText('Easy', { exact: true })).toBeVisible();
  await clearSlot(page, 'number-game', 1);
});

test('REQ_3_5_typing_a_new_name_creates_and_picks_it_for_the_new_game', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Owen');
  await clearSlot(page, 'number-game', 1);

  await page.goto('/games/number-game');
  await page.getByRole('button', { name: 'New Game' }).first().click();
  await page.getByLabel('New player ID').fill(playerId);
  await page.getByRole('button', { name: 'Create and use' }).click();
  await expect(page.getByRole('heading', { name: new RegExp(`for ${playerId}`) })).toBeVisible();
  await page.getByRole('button', { name: 'Start game' }).click();
  await expect(page.getByText(new RegExp(`played by ${playerId}`))).toBeVisible();
  await clearSlot(page, 'number-game', 1);
});

test('REQ_3_6_picking_a_player_starts_a_new_block_game_in_an_empty_slot', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Pia');
  await createPlayer(page, playerId);
  await clearSlot(page, 'block-game', 1);

  await page.goto('/games/block-game');
  await page.getByRole('button', { name: 'New Game' }).first().click();
  await page.getByRole('button', { name: playerId }).click();
  await page.getByRole('button', { name: 'Start game' }).click();
  await expect(page).toHaveURL(/\/games\/block-game\/slots\/1\/saves\/[0-9a-f-]+$/);
  await expect(page.getByText(new RegExp(`played by ${playerId}`))).toBeVisible();
  await clearSlot(page, 'block-game', 1);
});

test('REQ_3_7_a_new_installation_lists_ten_save_slots_on_either_game_page', async ({ page }) => {
  for (const gameId of ['number-game', 'block-game']) {
    await page.goto(`/games/${gameId}`);
    await expect(page.getByRole('heading', { name: 'Slot 10', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: /^Slot \d+$/ })).toHaveCount(10);
  }
});

test('REQ_4_1_continuing_a_normal_game_shows_the_same_stage_score_board_and_uses', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Quin');
  await createPlayer(page, playerId);
  await clearSlot(page, 'number-game', 1);
  const rows = ['1.2.3.4.5.', '.6.7.8.9..', '11........'];
  seedNumberSave(1, playerId, {
    score: 1250,
    stage: 4,
    addNumbersLeft: 3,
    rows,
  });

  await openPlayPage(page, 'number-game', 1, SAVE_ID);
  await expectNumberBoard(page, rows);
  const fields = page.locator('.status-bar dd');
  await expect(fields.nth(0)).toHaveText('1250');
  await expect(fields.nth(1)).toHaveText('4');
  await expect(fields.nth(2)).toHaveText('Normal');
  await expect(page.getByRole('button', { name: /Add Numbers \(3 left\)/ })).toBeVisible();
  await clearSlot(page, 'number-game', 1);
});

test('REQ_4_2_a_move_saved_on_one_device_is_shown_when_the_save_is_opened_on_another', async ({
  page,
  browser,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Rami');
  await createPlayer(page, playerId);
  const slotNumber = await firstEmptySlot(page, 'number-game');
  const started = await startNumberGame(page, playerId, slotNumber);
  await openPlayPage(page, 'number-game', slotNumber, started.saveId);
  const saved = page.waitForResponse(
    (response) => response.url().includes('/moves') && response.ok(),
  );
  await clickPair(page, started.state, pairOf(started.state));
  await saved;
  const savedScore = await page.locator('.status-bar dd').first().textContent();
  const savedBoard = await numberBoardLabels(page);

  const otherContext = await browser.newContext();
  const otherPage = await otherContext.newPage();
  try {
    await openPlayPage(otherPage, 'number-game', slotNumber, started.saveId);
    await expect(otherPage.getByText(savedScore ?? '', { exact: true })).toBeVisible();
    expect(await numberBoardLabels(otherPage)).toEqual(savedBoard);
  } finally {
    await otherContext.close();
    await clearSlot(page, 'number-game', slotNumber);
  }
});

test('REQ_4_3_a_different_player_can_open_a_save_and_it_still_names_its_player', async ({
  page,
  browser,
}, testInfo) => {
  const owner = uniquePlayerId(testInfo, 'Sami');
  await createPlayer(page, owner);
  await clearSlot(page, 'number-game', 1);
  seedNumberSave(1, owner, { score: 30 });

  const otherContext = await browser.newContext();
  const otherPage = await otherContext.newPage();
  try {
    await openPlayPage(otherPage, 'number-game', 1, SAVE_ID);
    await expect(otherPage.getByText(new RegExp(`played by ${owner}`))).toBeVisible();
  } finally {
    await otherContext.close();
    await clearSlot(page, 'number-game', 1);
  }
});

test('REQ_4_4_a_used_block_slot_shows_its_summary_and_continues_where_it_stopped', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Tara');
  await createPlayer(page, playerId);
  await clearSlot(page, 'block-game', 1);
  seedBlockSave(1, playerId, { score: 420, linesCleared: 17 });

  await page.goto('/games/block-game');
  const firstSlot = slotCard(page, 1);
  await expect(firstSlot.getByText(playerId, { exact: true })).toBeVisible();
  await expect(firstSlot.getByText('420', { exact: true })).toBeVisible();
  await expect(firstSlot.getByText('Lines cleared')).toBeVisible();
  await expect(firstSlot.getByText('17', { exact: true })).toBeVisible();
  await expect(firstSlot.getByText('Last played')).toBeVisible();
  await expect(firstSlot.getByText(/12\/3\/2026/)).toBeVisible();

  await openPlayPage(page, 'block-game', 1, OTHER_SAVE_ID);
  await expect(page.getByText('Score', { exact: true })).toBeVisible();
  await expect(page.getByText('420', { exact: true })).toBeVisible();
  await expect(page.getByText('Lines', { exact: true })).toBeVisible();
  await expect(page.getByText('17', { exact: true })).toBeVisible();
  await expect(page.locator('li.slot')).toHaveCount(3);
  await expect(page.locator('li.slot').nth(0)).toHaveAttribute('aria-label', /1 block/);
  await expect(page.locator('li.slot').nth(1)).toHaveAttribute('aria-label', /4 blocks/);
  await expect(page.locator('li.slot').nth(2)).toHaveAttribute('aria-label', /3 blocks/);
  await clearSlot(page, 'block-game', 1);
});
