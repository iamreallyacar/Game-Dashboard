import { expect, test } from '@playwright/test';
import { colourCellsFromRows } from '../helpers/m10.js';
import { createPlayer, resetGameData, uniquePlayerId } from './m2-helpers.js';
import {
  boardWithSingleGroup,
  clickColourCell,
  expectColourBoard,
  expectColourStatus,
  openColourBoard,
} from './m10-helpers.js';

const FALL_ROWS: readonly string[] = [
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '.R........',
  '.B........',
  '.B........',
  'GRBGYRBGYR',
];

const FALLED_ROWS: readonly string[] = [
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '.R........',
  'GRBGYRBGYR',
];

const CLOSE_ONE_ROWS: readonly string[] = [
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  'RRB.......',
  'GYBRGYRGYR',
];

const CLOSED_ONE_ROWS: readonly string[] = [
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  'RR........',
  'GYRGYRGYR.',
];

const CLOSE_COLUMNS_ROWS: readonly string[] = [
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '...RR.....',
  'GYBBBBGYRG',
];

const CLOSED_COLUMNS_ROWS: readonly string[] = [
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  'GYRRGYRG..',
];

const SCORE_CASES: readonly {
  readonly size: number;
  readonly startingScore: number;
  readonly expectedScore: number;
}[] = [
  { size: 2, startingScore: 0, expectedScore: 10 },
  { size: 3, startingScore: 10, expectedScore: 40 },
  { size: 4, startingScore: 40, expectedScore: 100 },
  { size: 5, startingScore: 100, expectedScore: 200 },
  { size: 10, startingScore: 200, expectedScore: 650 },
];

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5_000);
});

test.afterEach(() => {
  resetGameData();
});

test('REQ_25_1_SYS_44_lets_the_remaining_tiles_fall_in_their_column_after_a_pop', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Tess');
  await createPlayer(page, playerId);
  await openColourBoard(page, playerId, FALL_ROWS);
  const cells = colourCellsFromRows(FALL_ROWS);

  await clickColourCell(page, cells, 71);
  await expect(page.getByText('2 tiles worth 10 points')).toBeVisible();
  const moveResponse = page.waitForResponse((response) => response.url().includes('/moves'));
  await clickColourCell(page, cells, 81);
  expect((await moveResponse).status()).toBe(200);

  await expectColourBoard(page, FALLED_ROWS);
  await expectColourStatus(page, 10, 11, 'Normal');
  await expect(page.locator('.board')).toBeInViewport();
});

test('REQ_25_2_SYS_44_closes_one_empty_column_and_moves_the_columns_to_its_right_left', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Uma');
  await createPlayer(page, playerId);
  await openColourBoard(page, playerId, CLOSE_ONE_ROWS);
  const cells = colourCellsFromRows(CLOSE_ONE_ROWS);

  await clickColourCell(page, cells, 82);
  const moveResponse = page.waitForResponse((response) => response.url().includes('/moves'));
  await clickColourCell(page, cells, 92);
  expect((await moveResponse).status()).toBe(200);

  await expectColourBoard(page, CLOSED_ONE_ROWS);
  await expectColourStatus(page, 10, 11, 'Normal');
});

test('REQ_25_3_SYS_44_closes_several_empty_columns_in_the_same_pop', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Vera');
  await createPlayer(page, playerId);
  await openColourBoard(page, playerId, CLOSE_COLUMNS_ROWS);
  const cells = colourCellsFromRows(CLOSE_COLUMNS_ROWS);

  await clickColourCell(page, cells, 92);
  await expect(page.getByText('4 tiles worth 60 points')).toBeVisible();
  const moveResponse = page.waitForResponse((response) => response.url().includes('/moves'));
  await clickColourCell(page, cells, 93);
  expect((await moveResponse).status()).toBe(200);

  await expectColourBoard(page, CLOSED_COLUMNS_ROWS);
  await expectColourStatus(page, 60, 8, 'Normal');
});

test('REQ_26_1_REQ_26_2_REQ_26_3_REQ_26_4_REQ_26_5_SYS_45_scores_groups_of_2_3_4_5_and_10_tiles', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Wen');
  await createPlayer(page, playerId);

  for (const [index, scoreCase] of SCORE_CASES.entries()) {
    const rows = boardWithSingleGroup(scoreCase.size);
    const cells = colourCellsFromRows(rows);
    await openColourBoard(page, playerId, rows, {
      slotNumber: index + 1,
      score: scoreCase.startingScore,
    });
    await clickColourCell(page, cells, 0);
    await expect(
      page.getByText(
        `${String(scoreCase.size)} tiles worth ${String(
          5 * scoreCase.size * (scoreCase.size - 1),
        )} points`,
      ),
    ).toBeVisible();
    const moveResponse = page.waitForResponse((response) => response.url().includes('/moves'));
    await clickColourCell(page, cells, scoreCase.size - 1);
    expect((await moveResponse).status()).toBe(200);
    await expectColourStatus(page, scoreCase.expectedScore, 100 - scoreCase.size, 'Normal');
  }
});

test('REQ_26_6_SYS_45_keeps_the_score_tiles_left_and_difficulty_visible_during_play', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Xena');
  await createPlayer(page, playerId);
  await openColourBoard(page, playerId, boardWithSingleGroup(2), {
    score: 1450,
    difficulty: 'hard',
  });

  const fields = page.locator('.status-bar dd');
  await expect(fields.nth(0)).toHaveText('1450');
  await expect(fields.nth(1)).toHaveText('100');
  await expect(fields.nth(2)).toHaveText('Hard');
  await expect(page.locator('.status-bar')).toBeVisible();
  await expect(page.locator('.status-bar')).toBeInViewport();
});
