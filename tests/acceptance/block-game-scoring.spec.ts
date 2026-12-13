import { expect, test, type Page } from '@playwright/test';
import {
  audioEvents,
  clipUrls,
  installAudioRecorder,
  isCheerClipUrl,
  waitForClipEvent,
} from './audio-recorder.js';
import {
  blockStatusValues,
  dragBlockSlotToCell,
  expectFilledBlockCells,
  openSeededBlockGame,
  readBlockBoard,
} from './block-game-helpers.js';
import { clearSlot, createPlayer, resetGameData, uniquePlayerId } from './dashboard-helpers.js';

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5_000);
});

test.afterEach(() => {
  resetGameData();
});

const EMPTY_ROWS = Array.from({ length: 10 }, () => '..........');
const ROW_4_AND_COLUMN_7 = [
  '.......0..',
  '.......0..',
  '.......0..',
  '.......0..',
  '0000000.00',
  '.......0..',
  '.......0..',
  '.......0..',
  '.......0..',
  '.......0..',
];

async function slotLabels(page: Page): Promise<readonly string[]> {
  return page
    .locator('li.slot')
    .evaluateAll((slots) => slots.map((slot) => slot.getAttribute('aria-label') ?? ''));
}

test('REQ_18_1_SYS_21_a_placement_can_clear_a_row_and_a_column_together_and_counts_the_crossing_cell_once', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Lena');
  await createPlayer(page, playerId);
  await openSeededBlockGame(page, {
    playerId,
    saveId: 'c23e4567-e89b-12d3-a456-426614174000',
    slots: ['single', 'single', 'single'],
    rows: ROW_4_AND_COLUMN_7,
    score: 0,
    linesCleared: 0,
  });
  await dragBlockSlotToCell(page, 0, 'single', 4, 7);
  const status = await blockStatusValues(page);
  expect(status).toEqual(['41', '1', '2']);
  const colours = await readBlockBoard(page);
  for (let column = 0; column < 10; column += 1) {
    expect(colours[40 + column]).toBeNull();
    expect(colours[column * 10 + 7]).toBeNull();
  }
  expect(colours[47]).toBeNull();
  await clearSlot(page, 'block-game', 1);
});

test('REQ_18_2_SYS_21_only_a_full_row_clears_and_the_rest_of_the_placed_shape_stays', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Mina');
  await createPlayer(page, playerId);
  await openSeededBlockGame(page, {
    playerId,
    saveId: 'd23e4567-e89b-12d3-a456-426614174000',
    slots: ['square-2', 'single', 'single'],
    rows: [...EMPTY_ROWS.slice(0, 4), '..00000000', ...EMPTY_ROWS.slice(5)],
    score: 0,
    linesCleared: 0,
  });
  await dragBlockSlotToCell(page, 0, 'square-2', 4, 0);
  await expectFilledBlockCells(page, [50, 51]);
  expect(await blockStatusValues(page)).toEqual(['14', '1', '1']);
  await clearSlot(page, 'block-game', 1);
});

test('REQ_18_3_SYS_21_clearing_two_lines_with_a_new_streak_of_3_scores_120_line_points', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Nora');
  await createPlayer(page, playerId);
  await openSeededBlockGame(page, {
    playerId,
    saveId: 'e23e4567-e89b-12d3-a456-426614174000',
    slots: ['single', 'single', 'single'],
    rows: ROW_4_AND_COLUMN_7,
    score: 0,
    linesCleared: 0,
    streak: 2,
    shapesPlaced: 3,
  });
  await dragBlockSlotToCell(page, 0, 'single', 4, 7);
  expect(await blockStatusValues(page)).toEqual(['121', '3', '2']);
  await clearSlot(page, 'block-game', 1);
});

test('REQ_18_4_REQ_18_5_SYS_21_the_streak_rises_after_a_clear_and_resets_after_a_quiet_placement', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Oona');
  await createPlayer(page, playerId);
  await openSeededBlockGame(page, {
    playerId,
    saveId: 'f23e4567-e89b-12d3-a456-426614174000',
    slots: ['single', 'single', 'single'],
    rows: ['.000000000', ...EMPTY_ROWS.slice(1)],
    score: 0,
    linesCleared: 0,
  });
  await dragBlockSlotToCell(page, 0, 'single', 0, 0);
  expect(await blockStatusValues(page)).toEqual(['11', '1', '1']);

  await page.goto('/games/block-game');
  await clearSlot(page, 'block-game', 1);
  await openSeededBlockGame(page, {
    playerId,
    slotNumber: 2,
    saveId: '123e4567-e89b-12d3-a456-426614174001',
    slots: ['single', 'single', 'single'],
    rows: EMPTY_ROWS,
    score: 0,
    linesCleared: 0,
    streak: 3,
    shapesPlaced: 3,
  });
  await dragBlockSlotToCell(page, 0, 'single', 0, 0);
  expect(await blockStatusValues(page)).toEqual(['1', '0', '0']);
  await clearSlot(page, 'block-game', 2);
});

test('REQ_18_6_SYS_21_the_score_streak_and_lines_stay_visible_during_play', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Pia');
  await createPlayer(page, playerId);
  await openSeededBlockGame(page, {
    playerId,
    saveId: '223e4567-e89b-12d3-a456-426614174001',
    slots: ['single', 'single', 'single'],
    rows: EMPTY_ROWS,
    score: 12,
    linesCleared: 5,
    streak: 3,
    shapesPlaced: 3,
  });
  expect(await blockStatusValues(page)).toEqual(['12', '3', '5']);
  await expect(page.getByText('Score', { exact: true })).toBeVisible();
  await expect(page.getByText('Streak', { exact: true })).toBeVisible();
  await expect(page.getByText('Lines', { exact: true })).toBeVisible();
  await clearSlot(page, 'block-game', 1);
});

test('REQ_18_7_REQ_18_9_SYS_21_a_2_by_2_square_scores_4_and_a_line_clear_shows_its_effect_and_points', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Quin');
  await createPlayer(page, playerId);
  await openSeededBlockGame(page, {
    playerId,
    saveId: '323e4567-e89b-12d3-a456-426614174001',
    slots: ['square-2', 'single', 'single'],
    rows: EMPTY_ROWS,
    score: 0,
    linesCleared: 0,
  });
  await dragBlockSlotToCell(page, 0, 'square-2', 0, 0);
  expect((await blockStatusValues(page))[0]).toBe('4');
  await expect(page.locator('.points')).toHaveCount(0);

  await page.goto('/games/block-game');
  await openSeededBlockGame(page, {
    playerId,
    slotNumber: 2,
    saveId: '423e4567-e89b-12d3-a456-426614174001',
    slots: ['single', 'single', 'single'],
    rows: ['.000000000', ...EMPTY_ROWS.slice(1)],
    score: 0,
    linesCleared: 0,
  });
  await dragBlockSlotToCell(page, 0, 'single', 0, 0);
  await expect(page.locator('.flash')).toHaveCount(10);
  await expect(page.locator('.points')).toHaveText('+11');
  await expect(page.locator('.cheer-words')).toBeVisible();
  await clearSlot(page, 'block-game', 2);
});

test('REQ_18_8_SYS_22_a_line_clear_plays_a_cheer_over_bells', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Rhea');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);
  await openSeededBlockGame(page, {
    playerId,
    saveId: '523e4567-e89b-12d3-a456-426614174001',
    slots: ['single', 'single', 'single'],
    rows: ['.000000000', ...EMPTY_ROWS.slice(1)],
    score: 0,
    linesCleared: 0,
  });
  const before = (await audioEvents(page)).length;
  await dragBlockSlotToCell(page, 0, 'single', 0, 0);
  await expect(page.locator('.points')).toHaveText('+11');
  await waitForClipEvent(page, before);
  const events = (await audioEvents(page)).slice(before);
  expect(clipUrls(events).some(isCheerClipUrl)).toBe(true);
  expect(events.filter((event) => event.kind === 'tone').length).toBeGreaterThanOrEqual(3);
  await clearSlot(page, 'block-game', 1);
});

test('REQ_18_10_SYS_21_a_streak_survives_the_hand_boundary_and_rises_on_the_next_clear', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Sara');
  await createPlayer(page, playerId);
  await openSeededBlockGame(page, {
    playerId,
    saveId: '623e4567-e89b-12d3-a456-426614174001',
    slots: ['single', null, null],
    rows: ['.000000000', '0.00000000', ...EMPTY_ROWS.slice(2)],
    score: 0,
    linesCleared: 0,
    streak: 2,
    shapesPlaced: 2,
    randomState: 0,
  });
  await dragBlockSlotToCell(page, 0, 'single', 0, 0);
  expect((await blockStatusValues(page))[1]).toBe('3');
  const labels = await slotLabels(page);
  const singleSlotIndex = labels.findIndex((label) => label.includes('1 block'));
  if (singleSlotIndex < 0) {
    throw new Error(`The new hand must hold a single cell: ${labels.join(' | ')}`);
  }
  await dragBlockSlotToCell(page, singleSlotIndex, 'single', 1, 1);
  expect((await blockStatusValues(page))[1]).toBe('4');
  await clearSlot(page, 'block-game', 1);
});
