import { expect, test, type Page } from '@playwright/test';
import { audioEvents, installAudioRecorder, waitForMoreAudioEvents } from './audio-recorder.js';
import { createPlayer, resetGameData, uniquePlayerId } from './dashboard-helpers.js';
import { openSeededNumberGame, seedNumberSave } from './number-game-helpers.js';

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

test('REQ_15_8_REQ_20_1_REQ_20_3_REQ_20_4_SYS_16_SYS_23_muting_stops_game_sounds_and_cheer_words_and_unmuting_restores_them', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Nell');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);
  await openSeededNumberGame(page, ['11......2.', '33......2.', '44........'], { playerId });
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
  await expect(page.locator('.cheer-words')).toHaveCount(0);
  expect((await audioEvents(page)).length).toBe(beforeMutedClear);
  await expect(page.locator('.points')).toHaveCount(0);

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
