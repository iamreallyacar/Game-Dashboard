import { expect, test, type Page } from '@playwright/test';
import { parseGameState } from '@local/block-game';
import {
  blockStatusValues,
  dragBlockSlotToCell,
  openSeededBlockGame,
  readBlockBoard,
  startBlockGame,
} from './block-game-helpers.js';
import {
  clearSlot,
  createPlayer,
  firstEmptySlot,
  openPlayPage,
  resetGameData,
  uniquePlayerId,
} from './dashboard-helpers.js';
import { clickPair, pairOf, startNumberGame } from './number-game-helpers.js';

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5_000);
});

test.afterEach(() => {
  resetGameData();
});

function slotLabels(page: Page): Promise<readonly string[]> {
  return page
    .locator('li.slot')
    .evaluateAll((slots) => slots.map((slot) => slot.getAttribute('aria-label') ?? ''));
}

async function noSidewaysScroll(page: Page, path: string): Promise<void> {
  const hasNoSidewaysScroll = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 1,
  );
  expect(hasNoSidewaysScroll, `${path} must not scroll sideways`).toBe(true);
}

test('REQ_16_1_SYS_17_a_new_block_game_shows_an_empty_10_by_10_board_with_three_shape_slots', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Ava');
  await createPlayer(page, playerId);
  await clearSlot(page, 'block-game', 1);
  const started = await startBlockGame(page, playerId, 1);
  const state = parseGameState(started.state);
  expect(state.cells).toHaveLength(100);
  expect(state.cells.every((cell) => cell === null)).toBe(true);
  await openPlayPage(page, 'block-game', 1, started.saveId);

  await expect(page.locator('.board .cell')).toHaveCount(100);
  await expect(page.getByRole('img', { name: 'Board, 10 by 10, 0 cells filled' })).toBeVisible();
  const gap = await page.locator('.board').evaluate((board) => getComputedStyle(board).gap);
  expect(gap).not.toBe('0px');
  const labels = await slotLabels(page);
  expect(labels).toHaveLength(3);
  for (const [index, label] of labels.entries()) {
    expect(label).toMatch(new RegExp(`^Slot ${String(index + 1)}: `));
    expect(label).not.toContain('empty');
  }
  await clearSlot(page, 'block-game', 1);
});

test('REQ_16_2_REQ_16_6_SYS_18_each_dealt_shape_has_a_fixed_size_within_5_by_5_a_colour_and_no_rotation', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Ben');
  await createPlayer(page, playerId);
  await clearSlot(page, 'block-game', 1);
  const started = await startBlockGame(page, playerId, 1);
  await openPlayPage(page, 'block-game', 1, started.saveId);

  const labels = await slotLabels(page);
  expect(labels).toHaveLength(3);
  for (const [index, label] of labels.entries()) {
    const match = /^Slot \d+: (\d+) blocks?, (\d+) wide, (\d+) tall/.exec(label);
    if (match === null) {
      throw new Error(`Slot ${String(index + 1)} must describe its shape: ${label}`);
    }
    const blockCount = Number(match[1]);
    expect(Number(match[2])).toBeLessThanOrEqual(5);
    expect(Number(match[3])).toBeLessThanOrEqual(5);
    const blocks = page.locator('li.slot').nth(index).locator('.block');
    await expect(blocks).toHaveCount(blockCount);
    const colours = await blocks.evaluateAll((elements) =>
      elements.map((element) => getComputedStyle(element).backgroundColor),
    );
    expect(colours.every((colour) => colour !== 'rgba(0, 0, 0, 0)')).toBe(true);
    expect(new Set(colours).size).toBe(1);
  }
  await expect(page.getByRole('button', { name: /rotate/i })).toHaveCount(0);
  await clearSlot(page, 'block-game', 1);
});

test('REQ_16_3_REQ_16_5_REQ_16_7_shapes_can_be_placed_in_any_order_and_a_new_hand_is_dealt_when_the_hand_ends', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Cleo');
  await createPlayer(page, playerId);
  await openSeededBlockGame(page, {
    playerId,
    saveId: '423e4567-e89b-12d3-a456-426614174000',
    slots: ['single', 'single', 'single'],
    rows: Array.from({ length: 10 }, () => '..........'),
    score: 0,
    linesCleared: 0,
  });

  await dragBlockSlotToCell(page, 2, 'single', 0, 2);
  await expect(page.locator('li.slot').nth(2)).toHaveAttribute('aria-label', /empty/);
  await expect(page.locator('li.slot').nth(0)).toHaveAttribute('aria-label', /1 block/);
  expect((await blockStatusValues(page))[0]).toBe('1');

  await dragBlockSlotToCell(page, 1, 'single', 0, 1);
  await expect(page.locator('li.slot').nth(1)).toHaveAttribute('aria-label', /empty/);
  expect((await blockStatusValues(page))[0]).toBe('2');

  await dragBlockSlotToCell(page, 0, 'single', 0, 0);
  const labels = await slotLabels(page);
  expect(labels).toHaveLength(3);
  for (const label of labels) {
    expect(label).not.toContain('empty');
  }
  expect((await blockStatusValues(page))[0]).toBe('3');
  await clearSlot(page, 'block-game', 1);
});

test('REQ_1_4_SYS_1_SYS_36_both_play_pages_load_without_sideways_scrolling_and_accept_this_viewports_input', async ({
  page,
}, testInfo) => {
  const numberPlayer = uniquePlayerId(testInfo, 'Dara');
  await createPlayer(page, numberPlayer);
  const numberSlot = await firstEmptySlot(page, 'number-game');
  const numberGame = await startNumberGame(page, numberPlayer, numberSlot);
  await openPlayPage(page, 'number-game', numberSlot, numberGame.saveId);
  await expect(page.locator('.board')).toBeVisible();
  await noSidewaysScroll(page, 'Number Game play page');
  const scoreBefore = (await page.locator('.status-bar dd').first().textContent()) ?? '';
  await clickPair(page, numberGame.state, pairOf(numberGame.state));
  await expect(page.locator('.status-bar dd').first()).not.toHaveText(scoreBefore);
  await clearSlot(page, 'number-game', numberSlot);

  const blockPlayer = uniquePlayerId(testInfo, 'Eda');
  await createPlayer(page, blockPlayer);
  await openSeededBlockGame(page, {
    playerId: blockPlayer,
    saveId: '523e4567-e89b-12d3-a456-426614174000',
    slots: ['single', 'single', 'single'],
    rows: Array.from({ length: 10 }, () => '..........'),
    score: 0,
    linesCleared: 0,
  });
  await expect(page.locator('.board')).toBeVisible();
  await noSidewaysScroll(page, 'Block Game play page');
  await dragBlockSlotToCell(page, 0, 'single', 0, 0);
  expect(await readBlockBoard(page)).toContain('rgb(224, 112, 90)');
  await clearSlot(page, 'block-game', 1);
});
