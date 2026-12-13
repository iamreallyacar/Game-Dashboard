import { expect, test, type Page } from '@playwright/test';
import { colourCellsFromRows } from '../helpers/game-fixtures.js';
import {
  audioEvents,
  clipUrls,
  installAudioRecorder,
  isBadClipUrl,
  isCheerClipUrl,
  stoppedClipCount,
  waitForClipCount,
  waitForMoreAudioEvents,
} from './audio-recorder.js';
import { openSeededBlockGame, selectBlockSlot } from './block-game-helpers.js';
import { clickColourCell, openColourBoard } from './colour-game-helpers.js';
import { createPlayer, resetGameData, slotCard, uniquePlayerId } from './dashboard-helpers.js';
import { openSeededNumberGame, seedNumberSave } from './number-game-helpers.js';

const EMPTY_BLOCK_ROWS = Array.from({ length: 10 }, () => '..........');
const RAPID_COLOUR_ROWS: readonly string[] = [
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  'RRRBBB.PP.',
  'BGYRGYRBYG',
];

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5_000);
});

test.afterEach(() => {
  resetGameData();
});

test('REQ_20_2_SYS_23_every_page_shows_the_one_header_mute_control', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Mona');
  await createPlayer(page, playerId);
  const saveId = seedNumberSave(1, playerId, { rows: ['11........'] });
  const paths = [
    '/',
    '/games/number-game',
    `/games/number-game/slots/1/saves/${saveId}`,
    '/games/number-game/slots/1',
    '/unknown/path',
  ];

  for (const path of paths) {
    await page.goto(path);
    const controls = page.locator('header').getByRole('button');
    await expect(controls).toHaveCount(1);
    await expect(controls).toBeVisible();
  }
});

test('REQ_20_5_SYS_23_the_mute_control_states_the_current_sound_state_and_the_action', async ({
  page,
}) => {
  await page.goto('/');

  const onControl = page.getByRole('button', { name: 'Sound on. Mute sound', exact: true });
  await expect(onControl).toBeVisible();
  await expect(onControl).toHaveAttribute('aria-pressed', 'false');

  await onControl.click();

  const offControl = page.getByRole('button', { name: 'Sound off. Unmute sound', exact: true });
  await expect(offControl).toBeVisible();
  await expect(offControl).toHaveAttribute('aria-pressed', 'true');
});

test('REQ_15_8_REQ_20_1_REQ_20_3_REQ_20_4_SYS_16_SYS_23_muting_stops_game_sounds_while_keeping_floating_blessing_and_curse_words', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Nell');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);
  await openSeededNumberGame(page, ['11.3.6..2.', '44......2.', '55........'], { playerId });
  const headerControl = page.locator('header button');

  const beforeFirstClear = (await audioEvents(page)).length;
  await clickCell(page, 1, 1);
  await clickCell(page, 1, 2);
  await waitForMoreAudioEvents(page, beforeFirstClear);
  await expect(page.locator('.cheer-words')).toBeVisible();
  await expect(page.locator('.cheer-words')).toHaveCount(0);

  await headerControl.click();
  await expect(headerControl).toContainText('Sound off');
  const beforeMutedClear = (await audioEvents(page)).length;
  await clickCell(page, 2, 1);
  await clickCell(page, 2, 2);
  await expect(page.locator('.points')).toHaveText('+10');
  await expect(page.locator('.cheer-words')).toBeVisible();
  expect((await audioEvents(page)).length).toBe(beforeMutedClear);
  await expect(page.locator('.cheer-words')).toHaveCount(0);

  await clickCell(page, 1, 4);
  await clickCell(page, 1, 6);
  await expect(page.locator('.curse-words')).toBeVisible();
  expect((await audioEvents(page)).length).toBe(beforeMutedClear);
  await expect(page.locator('.curse-words')).toHaveCount(0);

  await headerControl.click();
  await expect(headerControl).toContainText('Sound on');
  const beforeUnmutedClear = (await audioEvents(page)).length;
  await clickCell(page, 3, 1);
  await clickCell(page, 3, 2);
  await waitForMoreAudioEvents(page, beforeUnmutedClear);
  await expect(page.locator('.cheer-words')).toBeVisible();
});

test('REQ_20_6_SYS_23_muting_on_one_device_leaves_sound_on_another_device', async ({
  page,
  browser,
}) => {
  await page.goto('/');
  const laptopControl = page.locator('header button');
  await laptopControl.click();
  await expect(laptopControl).toContainText('Sound off');

  const origin = new URL(page.url()).origin;
  const phoneContext = await browser.newContext({ baseURL: origin });
  try {
    const phonePage = await phoneContext.newPage();
    await phonePage.goto('/');
    const phoneControl = phonePage.locator('header button');
    await expect(phoneControl).toContainText('Sound on');
    await expect(phoneControl).not.toContainText('Sound off');
  } finally {
    await phoneContext.close();
  }
});

test('REQ_20_9_rapid_blessings_and_curses_play_to_completion_without_cutting_off_clips_across_all_three_games', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Opal');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);

  await openSeededNumberGame(page, ['11223.6.9.'], { playerId });
  const beforeNumber = (await audioEvents(page)).length;
  await clickCell(page, 1, 1);
  await clickCell(page, 1, 2);
  await clickCell(page, 1, 3);
  await clickCell(page, 1, 4);
  await clickCell(page, 1, 5);
  await clickCell(page, 1, 7);
  await waitForClipCount(page, beforeNumber, 3);
  const numberClips = clipUrls((await audioEvents(page)).slice(beforeNumber));
  expect(numberClips.filter(isCheerClipUrl).length).toBeGreaterThanOrEqual(2);
  expect(numberClips.filter(isBadClipUrl).length).toBeGreaterThanOrEqual(1);
  expect(await stoppedClipCount(page)).toBe(0);

  await openSeededBlockGame(page, {
    playerId,
    saveId: 'f23e4567-e89b-12d3-a456-426614174009',
    slots: [null, null, 'single'],
    rows: EMPTY_BLOCK_ROWS,
    score: 0,
    linesCleared: 0,
    shapesPlaced: 2,
  });
  const beforeBlock = (await audioEvents(page)).length;
  await selectBlockSlot(page, 0);
  await selectBlockSlot(page, 1);
  await waitForClipCount(page, beforeBlock, 2);
  expect(clipUrls((await audioEvents(page)).slice(beforeBlock)).every(isBadClipUrl)).toBe(true);
  expect(await stoppedClipCount(page)).toBe(0);

  await openColourBoard(page, playerId, RAPID_COLOUR_ROWS);
  const cells = colourCellsFromRows(RAPID_COLOUR_ROWS);
  const beforeColour = (await audioEvents(page)).length;
  await clickColourCell(page, cells, 80);
  await clickColourCell(page, cells, 81);
  await clickColourCell(page, cells, 83);
  await clickColourCell(page, cells, 84);
  await clickColourCell(page, cells, 99);
  await waitForClipCount(page, beforeColour, 5);
  const colourClips = clipUrls((await audioEvents(page)).slice(beforeColour));
  expect(colourClips.filter(isCheerClipUrl).length).toBeGreaterThanOrEqual(2);
  expect(colourClips.filter(isBadClipUrl).length).toBeGreaterThanOrEqual(1);
  expect(await stoppedClipCount(page)).toBe(0);
});

test('REQ_20_10_muted_blessings_and_curses_still_appear_for_two_seconds_respecting_reduced_motion', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Paz');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await openSeededNumberGame(page, ['3.6.....1.'], { playerId });
  await page.locator('header button').click();
  await expect(page.locator('header button')).toContainText('Sound off');
  const beforeNumber = (await audioEvents(page)).length;
  await clickCell(page, 1, 1);
  await clickCell(page, 1, 3);
  const numberCurse = page.locator('.curse-words');
  await expect(numberCurse).toBeVisible();
  const numberAnim = await numberCurse.evaluate((element) => ({
    name: getComputedStyle(element).animationName,
    duration: getComputedStyle(element).animationDuration,
  }));
  expect(numberAnim.name).toContain('fade');
  expect(numberAnim.name).not.toContain('up');
  expect(['2s', '2000ms']).toContain(numberAnim.duration);
  expect((await audioEvents(page)).length).toBe(beforeNumber);

  await openSeededBlockGame(page, {
    playerId,
    saveId: 'e33e4567-e89b-12d3-a456-426614174010',
    slots: [null, 'single', 'single'],
    rows: EMPTY_BLOCK_ROWS,
    score: 0,
    linesCleared: 0,
    shapesPlaced: 1,
  });
  const beforeBlock = (await audioEvents(page)).length;
  await selectBlockSlot(page, 0);
  const blockCurse = page.locator('li.slot').first().locator('.curse-words');
  await expect(blockCurse).toBeVisible();
  const blockAnim = await blockCurse.evaluate((element) => ({
    name: getComputedStyle(element).animationName,
    duration: getComputedStyle(element).animationDuration,
  }));
  expect(blockAnim.name).toContain('fade');
  expect(blockAnim.name).not.toContain('up');
  expect(['2s', '2000ms']).toContain(blockAnim.duration);
  expect((await audioEvents(page)).length).toBe(beforeBlock);

  await openColourBoard(page, playerId, RAPID_COLOUR_ROWS);
  const cells = colourCellsFromRows(RAPID_COLOUR_ROWS);
  const beforeColour = (await audioEvents(page)).length;
  await clickColourCell(page, cells, 80);
  await clickColourCell(page, cells, 81);
  const colourBlessing = page.locator('.cheer-words');
  await expect(colourBlessing).toBeVisible();
  await clickColourCell(page, cells, 99);
  const colourCurse = page.locator('.curse-words');
  await expect(colourCurse).toBeVisible();
  const colourAnim = await colourCurse.evaluate((element) => ({
    name: getComputedStyle(element).animationName,
    duration: getComputedStyle(element).animationDuration,
  }));
  expect(colourAnim.name).toContain('fade');
  expect(colourAnim.name).not.toContain('up');
  expect(['2s', '2000ms']).toContain(colourAnim.duration);
  expect((await audioEvents(page)).length).toBe(beforeColour);
});

test('REQ_20_11_menu_controls_outside_active_board_play_produce_no_sound_while_in_game_sounds_stay_active', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Rory');
  await installAudioRecorder(page);
  await page.goto('/');
  await page.getByRole('link', { name: /Number Game/ }).click();
  await slotCard(page, 1).getByRole('button', { name: 'New Game' }).click();
  await page.getByLabel('New player ID').fill(playerId);
  await page.getByRole('button', { name: 'Create and use' }).click();
  await page.getByRole('radio', { name: /Easy/ }).check();
  await page.getByRole('button', { name: 'Start game' }).click();
  await expect(page.locator('.board')).toBeVisible();
  expect(await audioEvents(page)).toHaveLength(0);

  const firstCell = page.locator('.board button.cell').first();
  await firstCell.click();
  await waitForMoreAudioEvents(page, 0);
  expect((await audioEvents(page)).some((event) => event.kind === 'tone')).toBe(true);
});

async function clickCell(page: Page, row: number, column: number): Promise<void> {
  const board = await page
    .locator('.board button.cell')
    .evaluateAll((cells) => cells.map((cell) => cell.getAttribute('aria-label')));
  const prefix = `Row ${String(row)}, column ${String(column)}: `;
  const label = board.find((value) => value?.startsWith(prefix));
  if (label === null || label === undefined) {
    throw new Error(`Board cell row ${String(row)}, column ${String(column)} is missing`);
  }
  await page.getByRole('button', { name: label, exact: true }).click();
}
