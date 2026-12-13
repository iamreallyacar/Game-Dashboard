import { expect, test } from '@playwright/test';
import { colourCellsFromRows } from '../helpers/m10.js';
import { createPlayer, resetGameData, uniquePlayerId } from './m2-helpers.js';
import {
  clickColourCell,
  expectColourBoard,
  expectColourStatus,
  openColourBoard,
  readColourSaveState,
} from './m10-helpers.js';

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

const AFTER_POP_ROWS: readonly string[] = [
  'R..YRBGYRB',
  'GBGBGYRBGY',
  'BYGYRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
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

const ZERO_LEFT_ROWS: readonly string[] = [
  'PP........',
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
  '..RBGY....',
  '..GYRB....',
  '..RBGY....',
  '..........',
  '..........',
  '..........',
];

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5_000);
});

test.afterEach(() => {
  resetGameData();
});

test('REQ_26_7_REQ_26_10_SYS_45_ends_with_12_tiles_left_and_no_clear_bonus', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Yara');
  await createPlayer(page, playerId);
  await openColourBoard(page, playerId, TWELVE_LEFT_ROWS, { score: 890 });
  const cells = colourCellsFromRows(TWELVE_LEFT_ROWS);

  await clickColourCell(page, cells, 0);
  const moveResponse = page.waitForResponse((response) => response.url().includes('/moves'));
  await clickColourCell(page, cells, 1);
  expect((await moveResponse).status()).toBe(200);

  await expect(page.getByRole('heading', { name: 'Game over' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Game over' })).toBeInViewport();
  await expect(page.getByText('900', { exact: true }).first()).toBeVisible();
  await expect(page.getByText(/12 tiles left/).first()).toBeVisible();
  await expect(page.getByText(/clear bonus/i)).toHaveCount(0);
});

test('REQ_26_8_REQ_26_11_SYS_45_adds_the_clear_bonus_records_one_normal_result_and_frees_the_slot', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Zara');
  await createPlayer(page, playerId);
  await openColourBoard(page, playerId, FOUR_LEFT_ROWS, { score: 490 });
  const cells = colourCellsFromRows(FOUR_LEFT_ROWS);

  await clickColourCell(page, cells, 4);
  const moveResponse = page.waitForResponse((response) => response.url().includes('/moves'));
  await clickColourCell(page, cells, 5);
  expect((await moveResponse).status()).toBe(200);

  await expect(page.getByText('1100', { exact: true }).first()).toBeVisible();
  await expect(page.getByText(/4 tiles left/).first()).toBeVisible();
  await expect(page.getByText(/4 tiles left/).first()).toBeInViewport();
  await expect(page.getByText(/clear bonus of 600/).first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'New Game' })).toBeInViewport();
  await expect(page.getByRole('link', { name: 'Dashboard', exact: true })).toBeInViewport();

  const scores = await page.request.get('/api/games/colour-game/high-scores?category=normal');
  expect(scores.status()).toBe(200);
  const scoreBody = (await scores.json()) as {
    readonly highScores: readonly {
      readonly playerId: string;
      readonly score: number;
      readonly category: string;
      readonly details: { readonly tilesLeft: number };
    }[];
  };
  const playerResults = scoreBody.highScores.filter((result) => result.playerId === playerId);
  expect(playerResults).toHaveLength(1);
  expect(playerResults[0]).toMatchObject({
    score: 1100,
    category: 'normal',
    details: { tilesLeft: 4 },
  });

  const slots = await page.request.get('/api/games/colour-game/slots');
  const slotBody = (await slots.json()) as {
    readonly slots: readonly { readonly save: unknown }[];
  };
  expect(slotBody.slots.every((slot) => slot.save === null)).toBe(true);
});

test('REQ_26_9_SYS_45_adds_1000_and_says_the_board_was_cleared_when_no_tiles_remain', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Abe');
  await createPlayer(page, playerId);
  await openColourBoard(page, playerId, ZERO_LEFT_ROWS);
  const cells = colourCellsFromRows(ZERO_LEFT_ROWS);

  await clickColourCell(page, cells, 0);
  const moveResponse = page.waitForResponse((response) => response.url().includes('/moves'));
  await clickColourCell(page, cells, 1);
  expect((await moveResponse).status()).toBe(200);

  await expect(page.getByText('You cleared the whole board.')).toBeVisible();
  await expect(page.getByText('1010', { exact: true }).first()).toBeVisible();
  await expect(page.getByText(/board cleared/i).first()).toBeVisible();
  await expect(page.getByText(/board cleared/i).first()).toBeInViewport();
  await expect(page.getByText(/clear bonus of 1000/).first()).toBeVisible();
});

test('REQ_26_12_SYS_4_SYS_5_a_popped_game_stays_in_its_slot_and_reopens_after_a_reload', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Bea');
  await createPlayer(page, playerId);
  const { saveId } = await openColourBoard(page, playerId, SELECTION_ROWS);
  const cells = colourCellsFromRows(SELECTION_ROWS);

  await clickColourCell(page, cells, 21);
  const moveResponse = page.waitForResponse((response) => response.url().includes('/moves'));
  await clickColourCell(page, cells, 22);
  expect((await moveResponse).status()).toBe(200);
  expect(readColourSaveState(saveId)).toMatchObject({ score: 10, tilesLeft: 98 });

  await page.reload();
  await expect(page.locator('.board')).toBeVisible();
  await expect(page.locator('.board')).toBeInViewport();
  await expectColourStatus(page, 10, 98, 'Normal');
  await expectColourBoard(page, AFTER_POP_ROWS);
  await expect(page).toHaveURL(new RegExp('/saves/' + saveId + '$'));
});
