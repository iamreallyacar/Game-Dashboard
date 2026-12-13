import { expect, test } from '@playwright/test';
import { colourCellsFromRows } from '../helpers/game-fixtures.js';
import {
  audioEvents,
  clipUrls,
  installAudioRecorder,
  isCheerClipUrl,
  waitForClipEvent,
  waitForMoreAudioEvents,
} from './audio-recorder.js';
import { clickColourCell, expectColourStatus, openColourBoard } from './colour-game-helpers.js';
import { createPlayer, resetGameData, uniquePlayerId } from './dashboard-helpers.js';

const TWO_GROUP_ROWS: readonly string[] = [
  'BBBBRBGYRB',
  'GYRGGYRBGY',
  'RBGYRBGYRB',
  'GYRBGYRBGY',
  'RBGYRBGYRB',
  'RYRBGYRBGY',
  'GGGYRBGYRB',
  'RYRBGYRBGY',
  'RBGYRBGYRB',
  'GYRBGYRBGY',
];

const GREEN_AND_YELLOW_ROWS: readonly string[] = [
  'BBBBRBGYRB',
  'GYRGGYRBGY',
  'RBGYRBGYRB',
  'GYRBGYRBGY',
  '....Y.....',
  'RYRBGYRBGY',
  'GGGYRBGYRB',
  'RYRBGYRBGY',
  'RBGYRBGYRB',
  'GYRBGYRBGY',
];

const BIG_GROUP_ROWS: readonly string[] = [
  'RRRRR.....',
  '..........',
  '..........',
  '..........',
  '..........',
  'BBBBB.....',
  '..........',
  '..........',
  '..........',
  '........GG',
];

const AFTER_RED_POP_ROWS: readonly string[] = [
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  'BBBBBGG...',
];

const FOUR_LEFT_ROWS: readonly string[] = [
  'RBGYPP....',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
];

const TWELVE_LEFT_ROWS: readonly string[] = [
  'PP........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..RBGY....',
  '..GYRB....',
  '..RBGY....',
  '..........',
  '..........',
];

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5_000);
});

test.afterEach(() => {
  resetGameData();
});

test('REQ_27_1_REQ_27_3_REQ_27_4_SYS_46_shows_points_plays_the_selection_and_pop_sounds_and_shows_no_cheer_words', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Cleo');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);
  await openColourBoard(page, playerId, TWO_GROUP_ROWS);
  const cells = colourCellsFromRows(TWO_GROUP_ROWS);

  const beforeSelection = (await audioEvents(page)).length;
  await clickColourCell(page, cells, 61);
  await waitForMoreAudioEvents(page, beforeSelection);
  expect((await audioEvents(page)).slice(beforeSelection).some((e) => e.kind === 'tone')).toBe(
    true,
  );

  const beforePop = (await audioEvents(page)).length;
  const moveResponse = page.waitForResponse((response) => response.url().includes('/moves'));
  await clickColourCell(page, cells, 62);
  expect((await moveResponse).status()).toBe(200);
  await waitForClipEvent(page, beforePop);
  const popUrls = clipUrls((await audioEvents(page)).slice(beforePop));
  expect(popUrls.some((url) => url.includes('wood-knock'))).toBe(true);
  expect(popUrls.some(isCheerClipUrl)).toBe(false);

  const points = page.getByText('+30', { exact: true });
  await expect(points).toBeVisible();
  await expect(points).toBeInViewport();
  await expect(page.locator('.cheer-words')).toHaveCount(0);
  await expectColourStatus(page, 30, 97, 'Normal');
});

test('REQ_27_7_SYS_46_plays_the_shared_wrong_match_sound_for_a_refused_selection', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Dana');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);
  await openColourBoard(page, playerId, GREEN_AND_YELLOW_ROWS);
  const cells = colourCellsFromRows(GREEN_AND_YELLOW_ROWS);

  await clickColourCell(page, cells, 61);
  const beforeRefusal = (await audioEvents(page)).length;
  await clickColourCell(page, cells, 44);
  await waitForClipEvent(page, beforeRefusal);
  const refusalUrls = clipUrls((await audioEvents(page)).slice(beforeRefusal));
  expect(refusalUrls.some((url) => url.includes('wrong-match-fanshu'))).toBe(true);
  await expect(page.locator('.board button.selected')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Yellow filled star, row 5 column 5', exact: true }),
  ).toHaveClass(/rejected/);
});

test('REQ_27_2_SYS_24_SYS_46_keeps_the_popped_tiles_highlighted_and_the_points_visible_under_reduced_motion', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Eli');
  await createPlayer(page, playerId);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openColourBoard(page, playerId, TWO_GROUP_ROWS);
  const cells = colourCellsFromRows(TWO_GROUP_ROWS);

  await clickColourCell(page, cells, 61);
  const moveResponse = page.waitForResponse((response) => response.url().includes('/moves'));
  await clickColourCell(page, cells, 62);
  expect((await moveResponse).status()).toBe(200);

  await expect(page.locator('.static-highlight')).toHaveCount(3);
  const points = page.getByText('+30', { exact: true });
  await expect(points).toBeVisible();
  await expect(points).toBeInViewport();

  await expect(page.locator('.board button').first()).toBeEnabled();
  await expect(page.locator('.board')).toBeInViewport();
});

test('REQ_27_5_SYS_46_a_big_pop_plays_a_chinese_cheer_and_shows_its_words_beside_the_points', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Rina');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);
  await openColourBoard(page, playerId, BIG_GROUP_ROWS);
  const cells = colourCellsFromRows(BIG_GROUP_ROWS);

  await clickColourCell(page, cells, 0);
  const beforePop = (await audioEvents(page)).length;
  const moveResponse = page.waitForResponse((response) => response.url().includes('/moves'));
  await clickColourCell(page, cells, 1);
  expect((await moveResponse).status()).toBe(200);
  await waitForClipEvent(page, beforePop);

  const newEvents = (await audioEvents(page)).slice(beforePop);
  const urls = clipUrls(newEvents);
  expect(urls.some((url) => url.includes('wood-knock'))).toBe(true);
  expect(urls.some(isCheerClipUrl)).toBe(true);
  const points = page.getByText('+100', { exact: true });
  await expect(points).toBeVisible();
  await expect(points).toBeInViewport();
  const words = page.locator('.cheer-words');
  await expect(words).toHaveCount(1);
  await expect(words).toBeVisible();
  await expect(words).toBeInViewport();
});

test('REQ_27_8_SYS_46_a_game_ending_clear_bonus_pop_plays_a_cheer_over_bells_and_keeps_the_bonus_visible', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Sara');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);
  await openColourBoard(page, playerId, FOUR_LEFT_ROWS, { score: 490 });
  const cells = colourCellsFromRows(FOUR_LEFT_ROWS);

  await clickColourCell(page, cells, 4);
  const beforePop = (await audioEvents(page)).length;
  const moveResponse = page.waitForResponse((response) => response.url().includes('/moves'));
  await clickColourCell(page, cells, 5);
  expect((await moveResponse).status()).toBe(200);
  await waitForClipEvent(page, beforePop);

  const newEvents = (await audioEvents(page)).slice(beforePop);
  const urls = clipUrls(newEvents);
  expect(newEvents.some((event) => event.kind === 'tone')).toBe(true);
  expect(urls.some(isCheerClipUrl)).toBe(true);
  expect(urls.some((url) => url.includes('wood-knock'))).toBe(false);
  expect(urls.some((url) => url.includes('game-over-'))).toBe(false);
  const bonus = page.getByText(/Clear bonus \+600/);
  await expect(bonus).toBeVisible();
  await expect(bonus).toBeInViewport();
  const words = page.locator('.cheer-words');
  await expect(words).toBeVisible();
  await expect(words).toBeInViewport();
  await expect(page.getByRole('heading', { name: 'Game over' })).toBeInViewport();
});

test('REQ_27_9_SYS_46_a_game_ending_pop_without_a_clear_bonus_plays_the_groan_alone_with_no_words', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Tara');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);
  await openColourBoard(page, playerId, TWELVE_LEFT_ROWS, { score: 890 });
  const cells = colourCellsFromRows(TWELVE_LEFT_ROWS);

  await clickColourCell(page, cells, 0);
  const beforePop = (await audioEvents(page)).length;
  const moveResponse = page.waitForResponse((response) => response.url().includes('/moves'));
  await clickColourCell(page, cells, 1);
  expect((await moveResponse).status()).toBe(200);
  await waitForClipEvent(page, beforePop);

  const newEvents = (await audioEvents(page)).slice(beforePop);
  const urls = clipUrls(newEvents);
  expect(urls.length).toBeGreaterThan(0);
  expect(urls.every((url) => url.includes('game-over-'))).toBe(true);
  expect(newEvents.some((event) => event.kind === 'tone')).toBe(false);
  await expect(page.locator('.cheer-words')).toHaveCount(0);
  await expect(page.getByText(/clear bonus/i)).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Game over' })).toBeInViewport();
});

test('REQ_27_6_SYS_46_a_muted_big_pop_shows_no_words_while_the_points_stay_visible', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Uma');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);
  await openColourBoard(page, playerId, BIG_GROUP_ROWS);
  const cells = colourCellsFromRows(BIG_GROUP_ROWS);
  const afterPopCells = colourCellsFromRows(AFTER_RED_POP_ROWS);

  const headerControl = page.locator('header button');
  await headerControl.click();
  await expect(headerControl).toContainText('Sound off');
  const beforeMutedPop = (await audioEvents(page)).length;
  await clickColourCell(page, cells, 0);
  const mutedMove = page.waitForResponse((response) => response.url().includes('/moves'));
  await clickColourCell(page, cells, 1);
  expect((await mutedMove).status()).toBe(200);
  await expect(page.getByText('+100', { exact: true })).toBeVisible();
  await expect(page.locator('.cheer-words')).toHaveCount(0);
  expect((await audioEvents(page)).length).toBe(beforeMutedPop);

  await headerControl.click();
  await expect(headerControl).toContainText('Sound on');
  await clickColourCell(page, afterPopCells, 90);
  const beforeUnmutedPop = (await audioEvents(page)).length;
  const unmutedMove = page.waitForResponse((response) => response.url().includes('/moves'));
  await clickColourCell(page, afterPopCells, 91);
  expect((await unmutedMove).status()).toBe(200);
  await waitForClipEvent(page, beforeUnmutedPop);
  const urls = clipUrls((await audioEvents(page)).slice(beforeUnmutedPop));
  expect(urls.some((url) => url.includes('wood-knock'))).toBe(true);
  expect(urls.some(isCheerClipUrl)).toBe(true);
  const words = page.locator('.cheer-words');
  await expect(words).toBeVisible();
  await expect(words).toBeInViewport();
});

test('REQ_27_2_SYS_24_SYS_46_reduced_motion_keeps_the_highlight_points_bonus_and_cheer_words_visible', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Vera');
  await createPlayer(page, playerId);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openColourBoard(page, playerId, FOUR_LEFT_ROWS, { score: 490 });
  const cells = colourCellsFromRows(FOUR_LEFT_ROWS);

  await clickColourCell(page, cells, 4);
  const moveResponse = page.waitForResponse((response) => response.url().includes('/moves'));
  await clickColourCell(page, cells, 5);
  expect((await moveResponse).status()).toBe(200);

  await expect(page.locator('.static-highlight')).toHaveCount(2);
  const points = page.getByText('+10', { exact: true });
  await expect(points).toBeVisible();
  await expect(points).toBeInViewport();
  const bonus = page.getByText(/Clear bonus \+600/);
  await expect(bonus).toBeVisible();
  await expect(bonus).toBeInViewport();
  const words = page.locator('.cheer-words');
  await expect(words).toBeVisible();
  await expect(words).toBeInViewport();
  await expect(page.locator('.pop-up')).toBeVisible();
  await expect(page.locator('.pop-up')).toHaveAttribute('style', /--cheer-duration: 2000ms/);
});
