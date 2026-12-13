import { expect, test } from '@playwright/test';
import {
  audioEvents,
  clipUrls,
  installAudioRecorder,
  isBadClipUrl,
  isCheerClipUrl,
  waitForClipEvent,
  waitForMoreAudioEvents,
} from './audio-recorder.js';
import { createPlayer, resetGameData, uniquePlayerId } from './dashboard-helpers.js';
import { clickBoardIndexes, openSeededNumberGame } from './number-game-helpers.js';

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5_000);
});

test.afterEach(() => {
  resetGameData();
});

test('REQ_15_1_SYS_16_a_cleared_pair_shows_bursts_and_floating_points_over_the_second_cell', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Kai');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['1........1', '2........2', '.3..7....1'], { playerId });
  await clickBoardIndexes(page, [21, 24]);
  await expect(page.locator('.over-cell.burst')).toHaveCount(2);
  const points = page.locator('.over-cell', { has: page.locator('.points') });
  await expect(points.locator('.points')).toHaveText('+10');
  await expect(points).toHaveAttribute('style', /--row:\s*2/);
  await expect(points).toHaveAttribute('style', /--column:\s*4/);
  await expect(page.locator('.status-bar dd').first()).toHaveText('10');
});

test('REQ_15_2_SYS_16_a_pair_clear_that_removes_one_row_scores_sixty_and_shows_sixty', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Lena');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['11........', '2.........'], { playerId });
  await clickBoardIndexes(page, [0, 1]);
  await expect(page.locator('.status-bar dd').first()).toHaveText('60');
  await expect(page.locator('.points')).toHaveText('+60');
});

test('REQ_15_3_SYS_16_cheer_words_appear_beside_the_points_larger_and_for_two_seconds', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Moe');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['11........'], { playerId });
  await clickBoardIndexes(page, [0, 1]);
  const cheer = page.locator('.cheer-words');
  await expect(cheer).toBeVisible();
  expect((await cheer.textContent())?.trim().length ?? 0).toBeGreaterThan(0);
  const sizes = await page.evaluate(() => {
    const cheerWords = document.querySelector('.cheer-words');
    const points = document.querySelector('.points');
    if (cheerWords === null || points === null) {
      throw new Error('A cheer and its points must be on screen');
    }
    return {
      cheerFont: parseFloat(getComputedStyle(cheerWords).fontSize),
      pointsFont: parseFloat(getComputedStyle(points).fontSize),
      duration: getComputedStyle(cheerWords).animationDuration,
    };
  });
  expect(sizes.cheerFont).toBeGreaterThan(sizes.pointsFont);
  expect(['2s', '2000ms']).toContain(sizes.duration);
});

test('REQ_15_4_SYS_16_select_a_wrong_match_add_numbers_and_a_hint_each_start_a_sound', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Nia');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);
  await openSeededNumberGame(page, ['3.6.....1.', '1234567891'], { playerId });

  let count = (await audioEvents(page)).length;
  const first = page.getByRole('button', { name: 'Row 1, column 1: 3', exact: true });
  await first.click();
  await waitForMoreAudioEvents(page, count);
  count = (await audioEvents(page)).length;

  await page.getByRole('button', { name: 'Row 1, column 3: 6', exact: true }).click();
  await waitForMoreAudioEvents(page, count);
  count = (await audioEvents(page)).length;

  await page.getByRole('button', { name: /^Add Numbers \(5 left\)$/ }).click();
  await waitForMoreAudioEvents(page, count);
  count = (await audioEvents(page)).length;

  await page.getByRole('button', { name: /^Hint \(3 left\)$/ }).click();
  await waitForMoreAudioEvents(page, count);
});

test('REQ_15_5_SYS_16_a_cleared_pair_plays_a_cheer_clip', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Ola');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);
  await openSeededNumberGame(page, ['11........'], { playerId });
  const before = (await audioEvents(page)).length;
  await clickBoardIndexes(page, [0, 1]);
  await waitForClipEvent(page, before);
  const urls = clipUrls((await audioEvents(page)).slice(before));
  expect(urls.some(isCheerClipUrl)).toBe(true);
});

test('REQ_15_6_SYS_16_a_wrong_match_plays_a_bad_clip_and_floats_error_curse_words_over_the_second_cell', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Pia');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);
  await openSeededNumberGame(page, ['3.6.....1.'], { playerId });
  const before = (await audioEvents(page)).length;
  await clickBoardIndexes(page, [0, 2]);
  await waitForClipEvent(page, before);
  const urls = clipUrls((await audioEvents(page)).slice(before));
  expect(urls.length).toBeGreaterThan(0);
  expect(urls.every(isBadClipUrl)).toBe(true);
  const curseCell = page.locator('.over-cell', { has: page.locator('.curse-words') });
  const curse = curseCell.locator('.curse-words');
  await expect(curse).toBeVisible();
  expect((await curse.textContent())?.trim().length ?? 0).toBeGreaterThan(0);
  await expect(curseCell).toHaveAttribute('style', /--row:\s*0/);
  await expect(curseCell).toHaveAttribute('style', /--column:\s*2/);
  const style = await curse.evaluate((element) => ({
    color: getComputedStyle(element).color,
    duration: getComputedStyle(element).animationDuration,
  }));
  expect(style.color).toBe('rgb(165, 54, 44)');
  expect(['2s', '2000ms']).toContain(style.duration);
});

test('REQ_15_7_SYS_16_a_move_that_ends_the_game_plays_only_the_bad_clip_and_floats_error_curse_words', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Quin');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);
  await openSeededNumberGame(page, ['11........', '23........'], {
    playerId,
    addNumbersLeft: 0,
  });
  await page.getByRole('button', { name: 'Row 1, column 1: 1', exact: true }).click();
  const before = (await audioEvents(page)).length;
  await page.getByRole('button', { name: 'Row 1, column 2: 1', exact: true }).click();
  await waitForClipEvent(page, before);
  const started = (await audioEvents(page)).slice(before);
  const urls = clipUrls(started);
  expect(urls.length).toBeGreaterThan(0);
  expect(urls.every(isBadClipUrl)).toBe(true);
  expect(started.some((event) => event.kind === 'tone')).toBe(false);
  await expect(page.locator('.cheer-words')).toHaveCount(0);
  const curseCell = page.locator('.over-cell', { has: page.locator('.curse-words') });
  const curse = curseCell.locator('.curse-words');
  await expect(curse).toBeVisible();
  await expect(curseCell).toHaveAttribute('style', /--row:\s*0/);
  await expect(curseCell).toHaveAttribute('style', /--column:\s*1/);
  const style = await curse.evaluate((element) => ({
    color: getComputedStyle(element).color,
    duration: getComputedStyle(element).animationDuration,
  }));
  expect(style.color).toBe('rgb(165, 54, 44)');
  expect(['2s', '2000ms']).toContain(style.duration);
});

test('REQ_15_9_SYS_16_a_stage_clear_plays_bells_over_a_cheer', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Rae');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);
  await openSeededNumberGame(page, ['11........'], { playerId });
  const before = (await audioEvents(page)).length;
  await clickBoardIndexes(page, [0, 1]);
  await waitForClipEvent(page, before);
  const started = (await audioEvents(page)).slice(before);
  expect(started.some((event) => event.kind === 'tone')).toBe(true);
  expect(clipUrls(started).some(isCheerClipUrl)).toBe(true);
});

test('REQ_15_10_SYS_16_a_pair_clear_that_removes_two_rows_scores_one_hundred_and_ten', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Sami');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['3.........', '7.........', '1.........'], { playerId });
  await clickBoardIndexes(page, [0, 10]);
  await expect(page.locator('.status-bar dd').first()).toHaveText('110');
  await expect(page.locator('.points')).toHaveText('+110');
});

test('REQ_20_7_SYS_24_a_cleared_pair_keeps_a_static_highlight_and_its_points_under_reduced_motion', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Tess');
  await createPlayer(page, playerId);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSeededNumberGame(page, ['11......1.'], { playerId });
  await clickBoardIndexes(page, [0, 1]);
  await expect(page.locator('.static-highlight')).toHaveCount(2);
  await expect(page.locator('.over-cell.burst')).toHaveCount(0);
  await expect(page.locator('.points')).toHaveText('+10');
  await expect(page.locator('.cheer-words')).toBeVisible();
  const animations = await page.evaluate(() => {
    const points = document.querySelector('.points');
    const cheerWords = document.querySelector('.cheer-words');
    if (points === null || cheerWords === null) {
      throw new Error('The points and cheer words must be on screen');
    }
    return {
      points: getComputedStyle(points).animationName,
      cheer: getComputedStyle(cheerWords).animationName,
    };
  });
  expect(animations.points).toContain('fade');
  expect(animations.points).not.toContain('up');
  expect(animations.cheer).toContain('fade');
  expect(animations.cheer).not.toContain('up');
});

test('REQ_20_7_SYS_24_a_refused_match_stays_clear_and_playable_under_reduced_motion', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Uli');
  await createPlayer(page, playerId);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSeededNumberGame(page, ['3..6....1.'], { playerId });
  await clickBoardIndexes(page, [0, 3]);
  await expect(page.locator('.rejected')).toHaveCount(2);
  await expect(page.getByText('Those numbers are not equal and do not add up to 10')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Row 1, column 1: 3', exact: true })).toBeEnabled();
});

test('REQ_1_4_REQ_15_6_row_one_and_column_ten_curse_words_stay_below_sticky_header_without_horizontal_scroll_and_match_the_played_clip', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Val');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);
  await page.addInitScript(() => {
    Math.random = () => 0.99;
  });
  await openSeededNumberGame(page, ['.......136'], { playerId });

  const before = (await audioEvents(page)).length;
  await clickBoardIndexes(page, [8, 9]);
  await waitForClipEvent(page, before);
  const urls = clipUrls((await audioEvents(page)).slice(before));
  expect(urls.some((url) => url.includes('wrong-match-fanshu'))).toBe(true);

  const curse = page.locator('.curse-words');
  await expect(curse).toHaveText('番薯');
  await page.waitForTimeout(800);
  const metrics = await page.evaluate(() => {
    window.scrollTo(50, window.scrollY);
    const stickyTop = document.querySelector('.sticky-top')?.getBoundingClientRect();
    const curseBox = document.querySelector('.curse-words')?.getBoundingClientRect();
    return {
      innerWidth: window.innerWidth,
      docScrollWidth: document.documentElement.scrollWidth,
      scrollX: window.scrollX,
      stickyBottom: stickyTop?.bottom ?? 0,
      curseTop: curseBox?.top ?? 0,
      curseRight: curseBox?.right ?? 0,
    };
  });
  expect(metrics.docScrollWidth).toBeLessThanOrEqual(metrics.innerWidth);
  expect(metrics.scrollX).toBe(0);
  expect(metrics.curseTop).toBeGreaterThanOrEqual(metrics.stickyBottom - 2);
  expect(metrics.curseRight).toBeLessThanOrEqual(metrics.innerWidth);
});
