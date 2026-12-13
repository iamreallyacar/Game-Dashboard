import { expect, test } from '@playwright/test';
import { colourCellsFromRows } from '../helpers/game-fixtures.js';
import {
  activateColourCell,
  boardWithSingleGroup,
  clickColourCell,
  expectColourBoard,
  expectColourStatus,
  openColourBoard,
  readColourSaveState,
} from './colour-game-helpers.js';
import { createPlayer, resetGameData, uniquePlayerId } from './dashboard-helpers.js';

const SELECTION_ROWS: readonly string[] = [
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'BRRYRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
];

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

const DIAGONAL_ROWS: readonly string[] = [
  'RBGYRBGYRB',
  'GYRBGYRBGY',
  'RBGYRBGYRB',
  'GYGRGYRBGY',
  'RBGYRBGYRB',
  'GYRBGYRBGY',
  'RBGYRBGYRB',
  'GYRBGYRBGY',
  'RBGYRBGYRB',
  'GYRBGYRBGY',
];

const EMPTY_PAIR_ROWS: readonly string[] = [
  '.BGYRBGYRB',
  'GYGBGYRBGY',
  'BRRYRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
];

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

test('REQ_24_1_REQ_24_2_SYS_43_SYS_5_highlights_a_group_then_pops_it_and_saves_only_the_pop', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Mira');
  await createPlayer(page, playerId);
  const { saveId } = await openColourBoard(page, playerId, SELECTION_ROWS);
  const cells = colourCellsFromRows(SELECTION_ROWS);
  await expect(page.locator('.board')).toBeInViewport();

  await clickColourCell(page, cells, 21);
  const preview = page.getByText('2 tiles worth 10 points');
  await expect(preview).toBeVisible();
  await expect(preview).toBeInViewport();
  await expect(page.locator('.board button.selected')).toHaveCount(2);
  await expectColourStatus(page, 0, 100, 'Normal');
  expect(readColourSaveState(saveId)).toMatchObject({ score: 0, tilesLeft: 100 });

  const moveResponse = page.waitForResponse((response) => response.url().includes('/moves'));
  await clickColourCell(page, cells, 22);
  expect((await moveResponse).status()).toBe(200);
  await expectColourStatus(page, 10, 98, 'Normal');
  await expect(page.getByText('+10', { exact: true })).toBeVisible();
  await expect(page.getByText('+10', { exact: true })).toBeInViewport();
  expect(readColourSaveState(saveId)).toMatchObject({ score: 10, tilesLeft: 98 });
});

test('REQ_24_3_SYS_43_moves_the_highlight_to_another_group_without_popping_or_saving', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Nadia');
  await createPlayer(page, playerId);
  const { saveId } = await openColourBoard(page, playerId, TWO_GROUP_ROWS);
  const cells = colourCellsFromRows(TWO_GROUP_ROWS);

  await clickColourCell(page, cells, 0);
  await expect(page.getByText('4 tiles worth 60 points')).toBeVisible();
  await expect(page.locator('.board button.selected')).toHaveCount(4);

  await clickColourCell(page, cells, 61);
  await expect(page.getByText('3 tiles worth 30 points')).toBeVisible();
  await expect(page.getByText('3 tiles worth 30 points')).toBeInViewport();
  await expect(page.locator('.board button.selected')).toHaveCount(3);
  await expectColourStatus(page, 0, 100, 'Normal');
  expect(readColourSaveState(saveId)).toMatchObject({ score: 0, tilesLeft: 100 });
});

test('REQ_24_4_REQ_24_6_SYS_43_refuses_an_isolated_or_diagonal_tile_and_clears_the_highlight', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Owen');
  await createPlayer(page, playerId);
  const { saveId } = await openColourBoard(page, playerId, GREEN_AND_YELLOW_ROWS);
  const cells = colourCellsFromRows(GREEN_AND_YELLOW_ROWS);

  await clickColourCell(page, cells, 61);
  await expect(page.locator('.board button.selected')).toHaveCount(3);
  await clickColourCell(page, cells, 44);
  await expect(page.locator('.board button.selected')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Yellow filled star, row 5 column 5', exact: true }),
  ).toHaveClass(/rejected/);
  await expectColourStatus(page, 0, 91, 'Normal');
  expect(readColourSaveState(saveId)).toMatchObject({ score: 0, tilesLeft: 91 });

  await page.goto('/games/colour-game');
  const diagonalPlayer = uniquePlayerId(testInfo, 'Pax');
  await createPlayer(page, diagonalPlayer);
  await openColourBoard(page, diagonalPlayer, DIAGONAL_ROWS);
  const diagonalCells = colourCellsFromRows(DIAGONAL_ROWS);
  await clickColourCell(page, diagonalCells, 33);
  await expect(page.locator('.board button.selected')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Red filled circle, row 4 column 4', exact: true }),
  ).toHaveClass(/rejected/);
});

test('REQ_24_5_SYS_43_clears_the_highlight_and_points_preview_when_an_empty_cell_is_selected', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Quin');
  await createPlayer(page, playerId);
  const { saveId } = await openColourBoard(page, playerId, EMPTY_PAIR_ROWS);
  const cells = colourCellsFromRows(EMPTY_PAIR_ROWS);

  await clickColourCell(page, cells, 21);
  await expect(page.getByText('2 tiles worth 10 points')).toBeVisible();
  await clickColourCell(page, cells, 0);
  await expect(page.getByText(/tiles worth/)).toHaveCount(0);
  await expect(page.locator('.board button.selected')).toHaveCount(0);
  expect(readColourSaveState(saveId)).toMatchObject({ score: 0, tilesLeft: 99 });
});

test('REQ_24_7_SYS_1_SYS_36_SYS_43_pops_a_group_with_a_finger_or_mouse_on_both_viewports', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Rosa');
  await createPlayer(page, playerId);
  await openColourBoard(page, playerId, SELECTION_ROWS);
  const cells = colourCellsFromRows(SELECTION_ROWS);

  await activateColourCell(page, cells, 21);
  await expect(page.locator('.board button.selected')).toHaveCount(2);
  await expect(page.locator('.board button.selected').first()).toBeInViewport();
  const moveResponse = page.waitForResponse((response) => response.url().includes('/moves'));
  await activateColourCell(page, cells, 22);
  expect((await moveResponse).status()).toBe(200);
  await expectColourStatus(page, 10, 98, 'Normal');
});

test('REQ_24_7_SYS_36_SYS_43_highlights_then_pops_with_the_keyboard_and_accessible_names', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Sven');
  await createPlayer(page, playerId);
  await openColourBoard(page, playerId, SELECTION_ROWS);
  const first = page.getByRole('button', {
    name: 'Red filled circle, row 3 column 2',
    exact: true,
  });
  await expect(first).toBeVisible();
  await expect(first).toBeInViewport();
  await first.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.board button.selected')).toHaveCount(2);
  const moveResponse = page.waitForResponse((response) => response.url().includes('/moves'));
  await page.keyboard.press('Enter');
  expect((await moveResponse).status()).toBe(200);
  await expectColourStatus(page, 10, 98, 'Normal');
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
