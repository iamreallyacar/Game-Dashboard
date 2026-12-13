import { expect, test } from '@playwright/test';
import {
  audioEvents,
  clipUrls,
  installAudioRecorder,
  isBadClipUrl,
  waitForClipEvent,
} from './audio-recorder.js';
import {
  blockStatusValues,
  chooseBlockCell,
  dragBlockSlotToCell,
  openSeededBlockGame,
  selectBlockSlot,
  startDragBlockSlotToCell,
} from './block-game-helpers.js';
import {
  clearSlot,
  createPlayer,
  resetGameData,
  slotCard,
  uniquePlayerId,
} from './dashboard-helpers.js';

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5_000);
});

test.afterEach(() => {
  resetGameData();
});

const EMPTY_ROWS = Array.from({ length: 10 }, () => '..........');
const INVERTED_CHECKERBOARD_ROWS = Array.from({ length: 10 }, (_, row) =>
  row % 2 === 0 ? '.0.0.0.0.0' : '0.0.0.0.0.',
);

test('REQ_19_1_SYS_22_a_block_game_ends_only_when_no_remaining_shape_fits_and_shows_the_final_result', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Tara');
  await createPlayer(page, playerId);
  await openSeededBlockGame(page, {
    playerId,
    saveId: '723e4567-e89b-12d3-a456-426614174001',
    slots: ['single', 'square-2', null],
    rows: INVERTED_CHECKERBOARD_ROWS,
    score: 419,
    linesCleared: 17,
    shapesPlaced: 1,
  });
  await dragBlockSlotToCell(page, 0, 'single', 0, 0);
  await expect(page.getByRole('heading', { name: 'Game over' })).toBeVisible();
  await expect(page.getByText('Final score 420 with 17 lines cleared')).toBeVisible();
  await expect(page.getByRole('link', { name: 'New Game' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Dashboard', exact: true })).toBeVisible();
  await expect(page.locator('li.slot')).toHaveCount(0);
  await clearSlot(page, 'block-game', 1);
});

test('REQ_19_2_SYS_22_after_a_block_game_ends_its_slot_is_empty_and_one_result_is_listed', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Uma');
  await createPlayer(page, playerId);
  await openSeededBlockGame(page, {
    playerId,
    saveId: '823e4567-e89b-12d3-a456-426614174001',
    slots: ['single', 'square-2', null],
    rows: INVERTED_CHECKERBOARD_ROWS,
    score: 419,
    linesCleared: 17,
    shapesPlaced: 1,
  });
  const moved = page.waitForResponse(
    (response) => response.url().includes('/moves') && response.ok(),
  );
  await dragBlockSlotToCell(page, 0, 'single', 0, 0);
  await moved;
  await expect(page.getByRole('heading', { name: 'Game over' })).toBeVisible();

  await page.goto('/games/block-game');
  await expect(slotCard(page, 1).getByText('Empty')).toBeVisible();
  const rows = page.locator('tbody tr');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText(playerId);
  await expect(rows.first()).toContainText('420');
  await expect(rows.first()).toContainText('Lines cleared');
  await expect(rows.first()).toContainText('17');
  await expect(page.getByLabel('Show')).toHaveCount(0);
});

test('REQ_19_3_SYS_22_an_in_progress_block_game_stays_in_its_slot_and_continues_after_a_reload', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Vera');
  await createPlayer(page, playerId);
  await openSeededBlockGame(page, {
    playerId,
    saveId: '923e4567-e89b-12d3-a456-426614174001',
    slots: ['single', 'square-2', 'line-3-horizontal'],
    rows: EMPTY_ROWS,
    score: 420,
    linesCleared: 17,
  });
  expect(await blockStatusValues(page)).toEqual(['420', '0', '17']);
  await page.reload();
  await expect(page.locator('.board')).toBeVisible();
  expect(await blockStatusValues(page)).toEqual(['420', '0', '17']);
  await page.goto('/games/block-game');
  await expect(slotCard(page, 1).getByText(playerId, { exact: true })).toBeVisible();
  await expect(slotCard(page, 1).getByRole('button', { name: 'Continue' })).toBeVisible();
  await clearSlot(page, 'block-game', 1);
});

test('REQ_19_4_SYS_22_a_placement_that_ends_the_game_plays_the_bad_sound_alone_and_floats_error_curse_words', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Wren');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);
  await openSeededBlockGame(page, {
    playerId,
    saveId: 'a23e4567-e89b-12d3-a456-426614174001',
    slots: ['single', 'square-2', null],
    rows: INVERTED_CHECKERBOARD_ROWS,
    score: 419,
    linesCleared: 17,
    shapesPlaced: 1,
  });
  const drop = await startDragBlockSlotToCell(page, 0, 'single', 0, 0);
  const beforeDrop = (await audioEvents(page)).length;
  await drop();
  await expect(page.getByRole('heading', { name: 'Game over' })).toBeVisible();
  await waitForClipEvent(page, beforeDrop);
  const events = (await audioEvents(page)).slice(beforeDrop);
  const urls = clipUrls(events);
  expect(urls.length).toBeGreaterThan(0);
  expect(urls.every(isBadClipUrl)).toBe(true);
  expect(events.some((event) => event.kind === 'tone')).toBe(false);
  const curseCell = page.locator('.board .over-cell', { has: page.locator('.curse-words') });
  const curse = curseCell.locator('.curse-words');
  await expect(curse).toBeVisible();
  await expect(curseCell).toHaveAttribute('style', /--row:\s*0/);
  await expect(curseCell).toHaveAttribute('style', /--column:\s*0/);
  const style = await curse.evaluate((element) => ({
    color: getComputedStyle(element).color,
    duration: getComputedStyle(element).animationDuration,
  }));
  expect(style.color).toBe('rgb(165, 54, 44)');
  expect(['2s', '2000ms']).toContain(style.duration);
  await clearSlot(page, 'block-game', 1);
});

test('REQ_19_5_SYS_22_a_placement_without_a_clear_plays_the_wooden_knock', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Xena');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);
  await openSeededBlockGame(page, {
    playerId,
    saveId: 'b23e4567-e89b-12d3-a456-426614174001',
    slots: ['single', 'single', 'single'],
    rows: EMPTY_ROWS,
    score: 0,
    linesCleared: 0,
  });
  const before = (await audioEvents(page)).length;
  await dragBlockSlotToCell(page, 0, 'single', 0, 0);
  await waitForClipEvent(page, before);
  const urls = clipUrls((await audioEvents(page)).slice(before));
  expect(urls.some((url) => url.includes('wood-knock'))).toBe(true);
  await clearSlot(page, 'block-game', 1);
});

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
