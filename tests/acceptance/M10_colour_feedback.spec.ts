import { expect, test } from '@playwright/test';
import { colourCellsFromRows } from '../helpers/m10.js';
import { createPlayer, resetGameData, uniquePlayerId } from './m2-helpers.js';
import { audioStarts, installAudioRecorder, waitForMoreAudioStarts } from './m3-helpers.js';
import { clickColourCell, expectColourStatus, openColourBoard } from './m10-helpers.js';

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

  const beforeSelection = (await audioStarts(page)).length;
  await clickColourCell(page, cells, 61);
  await waitForMoreAudioStarts(page, beforeSelection);
  expect(await audioStarts(page)).toContain('tone');

  const beforePop = (await audioStarts(page)).length;
  const moveResponse = page.waitForResponse((response) => response.url().includes('/moves'));
  await clickColourCell(page, cells, 62);
  expect((await moveResponse).status()).toBe(200);
  await waitForMoreAudioStarts(page, beforePop);
  expect(await audioStarts(page)).toContain('clip');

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
  const beforeRefusal = (await audioStarts(page)).length;
  await clickColourCell(page, cells, 44);
  await waitForMoreAudioStarts(page, beforeRefusal);
  expect(await audioStarts(page)).toContain('clip');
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
