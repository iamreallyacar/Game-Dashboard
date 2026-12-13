import { expect, test, type Page } from '@playwright/test';
import {
  audioEvents,
  clipUrls,
  installAudioRecorder,
  waitForMoreAudioEvents,
} from './audio-recorder.js';
import { clearSlot, createPlayer, resetGameData, uniquePlayerId } from './dashboard-helpers.js';
import {
  boardDigits,
  openSeededNumberGame,
  readNumberBoard,
  seedNumberSave,
  startAndOpenNumberGame,
  visiblePairCount,
} from './number-game-helpers.js';

const NO_PAIR_ROWS_16 = ['7495145326', '183627....'];
const PAIR_ROWS_16 = ['1123456789', '234567....'];

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5_000);
});

test.afterEach(() => {
  resetGameData();
});

async function expectReadingOrderFill(page: Page, numberCount: number): Promise<void> {
  const board = await readNumberBoard(page);
  expect(board.cells.filter((cell) => cell !== null)).toHaveLength(numberCount);
  expect(board.cells.slice(0, numberCount).every((cell) => cell !== null)).toBe(true);
  expect(board.cells.slice(numberCount).every((cell) => cell === null)).toBe(true);
}

async function clickCell(page: Page, row: number, column: number): Promise<void> {
  const board = await readNumberBoard(page);
  const index = (row - 1) * 10 + (column - 1);
  const digit = board.cells[index];
  if (digit === null || digit === undefined) {
    throw new Error(`Board cell row ${String(row)}, column ${String(column)} is empty`);
  }
  await page
    .getByRole('button', {
      name: `Row ${String(row)}, column ${String(column)}: ${String(digit)}`,
      exact: true,
    })
    .click();
}

async function useReshuffle(page: Page): Promise<void> {
  const reshuffle = page.getByRole('button', { name: /^Reshuffle \(1 left\)$/ });
  await expect(reshuffle).toBeVisible();
  await expect(reshuffle).toBeInViewport();
  await reshuffle.click();
  await expect(page.getByRole('button', { name: /^Reshuffle \(0 left\)$/ })).toBeDisabled();
}

test('REQ_22_2_REQ_22_6_SYS_41_a_new_game_shows_one_reshuffle_and_each_action_reset_note', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Nora');
  await createPlayer(page, playerId);

  for (const difficulty of ['easy', 'normal', 'hard'] as const) {
    await clearSlot(page, 'number-game', 1);
    await startAndOpenNumberGame(page, playerId, 1, difficulty);

    const reshuffle = page.getByRole('button', { name: /^Reshuffle \(1 left\)$/ });
    await expect(reshuffle).toBeVisible();
    await expect(reshuffle).toBeInViewport();
    const oncePerRound = page.getByText('(once per round)', { exact: true });
    await expect(oncePerRound).toBeVisible();
    await expect(oncePerRound).toBeInViewport();

    const resetNotes = page.getByText('(resets each stage)', { exact: true });
    await expect(resetNotes).toHaveCount(difficulty === 'hard' ? 1 : 2);
    await expect(resetNotes.first()).toBeInViewport();
    if (difficulty === 'hard') {
      await expect(page.getByRole('button', { name: /^Hint/ })).toHaveCount(0);
    } else {
      await expect(page.getByRole('button', { name: /^Hint/ })).toBeVisible();
    }
  }
});

test('REQ_22_1_SYS_41_reshuffle_rearranges_a_stuck_stage_two_board_without_clearing_or_rescoring', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Olga');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, NO_PAIR_ROWS_16, {
    playerId,
    stage: 2,
    score: 0,
    stateVersion: 2,
  });
  expect(await visiblePairCount(page)).toBe(0);
  const digitsBefore = [...(await boardDigits(page))].sort((first, second) => first - second);

  await useReshuffle(page);

  expect(await boardDigits(page)).toHaveLength(16);
  await expectReadingOrderFill(page, 16);
  expect([...(await boardDigits(page))].sort((first, second) => first - second)).toEqual(
    digitsBefore,
  );
  expect(await visiblePairCount(page)).toBeGreaterThanOrEqual(3);
  await expect(page.locator('.status-bar dd').first()).toHaveText('0');
  await expect(page.locator('.status-bar dd').nth(1)).toHaveText('2');
});

test('REQ_22_7_SYS_41_reshuffle_with_a_pair_in_line_of_sight_rearranges_without_clearing', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Pia');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, PAIR_ROWS_16, { playerId, stage: 2, score: 0, stateVersion: 2 });
  expect(await visiblePairCount(page)).toBeGreaterThan(0);

  await useReshuffle(page);

  expect(await boardDigits(page)).toHaveLength(16);
  await expectReadingOrderFill(page, 16);
  expect(await visiblePairCount(page)).toBeGreaterThanOrEqual(3);
  await expect(page.locator('.status-bar dd').first()).toHaveText('0');
  await expect(page.locator('.status-bar dd').nth(1)).toHaveText('2');
});

test('REQ_22_3_SYS_41_a_second_reshuffle_shows_no_uses_left_and_changes_nothing', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Quin');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, NO_PAIR_ROWS_16, { playerId, stage: 2, stateVersion: 2 });
  await useReshuffle(page);
  const labelsAfterFirstUse = await page
    .locator('.board button.cell')
    .evaluateAll((cells) => cells.map((cell) => cell.getAttribute('aria-label')));

  const spent = page.getByRole('button', { name: /^Reshuffle \(0 left\)$/ });
  await expect(spent).toBeDisabled();
  await spent.dispatchEvent('click');
  expect(
    await page
      .locator('.board button.cell')
      .evaluateAll((cells) => cells.map((cell) => cell.getAttribute('aria-label'))),
  ).toEqual(labelsAfterFirstUse);
});

test('REQ_22_4_SYS_41_a_new_stage_returns_add_numbers_and_hints_but_not_reshuffle', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Rae');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['11........'], {
    playerId,
    stage: 1,
    score: 0,
    stateVersion: 2,
  });
  await useReshuffle(page);
  await clickCell(page, 1, 1);
  await clickCell(page, 1, 2);

  await expect(page.locator('.status-bar dd').first()).toHaveText('560');
  await expect(page.locator('.status-bar dd').nth(1)).toHaveText('2');
  await expect(page.getByRole('button', { name: /^Add Numbers \(5 left\)$/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Hint \(3 left\)$/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Reshuffle \(0 left\)$/ })).toBeDisabled();
  await expect(page.getByText('(once per round)', { exact: true })).toBeVisible();
  await expect(page.getByText('(resets each stage)', { exact: true })).toHaveCount(2);
});

test('REQ_22_5_SYS_4_a_spent_reshuffle_stays_spent_when_the_save_opens_on_another_device', async ({
  page,
  browser,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Sami');
  await createPlayer(page, playerId);
  const saveId = seedNumberSave(1, playerId, {
    rows: ['3737......'],
    score: 1200,
    stage: 3,
    stateVersion: 2,
  });
  const path = `/games/number-game/slots/1/saves/${saveId}`;
  await page.goto(path);
  await expect(page.locator('.board')).toBeVisible();
  await useReshuffle(page);
  await expect(page.locator('.status-bar dd').first()).toHaveText('1200');
  await expect(page.locator('.status-bar dd').nth(1)).toHaveText('3');

  const origin = new URL(page.url()).origin;
  const otherDevice = await browser.newContext({
    baseURL: origin,
    viewport: { width: 1280, height: 800 },
  });
  try {
    const otherPage = await otherDevice.newPage();
    await otherPage.goto(path);
    await expect(otherPage.locator('.board')).toBeVisible();
    await expect(otherPage.locator('.status-bar dd').first()).toHaveText('1200');
    await expect(otherPage.locator('.status-bar dd').nth(1)).toHaveText('3');
    await expect(otherPage.getByRole('button', { name: /^Reshuffle \(0 left\)$/ })).toBeDisabled();
  } finally {
    await otherDevice.close();
  }
});

test('SYS_16_REQ_22_1_a_reshuffle_plays_its_sound_and_shows_feedback_but_stays_silent_and_wordless_when_muted', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Tara');
  await createPlayer(page, playerId);
  await installAudioRecorder(page);

  await clearSlot(page, 'number-game', 1);
  await startAndOpenNumberGame(page, playerId, 1, 'easy');
  const headerControl = page.locator('header button');
  await headerControl.click();
  await expect(headerControl).toContainText('Sound off');
  const mutedAudioCount = (await audioEvents(page)).length;
  await useReshuffle(page);
  await expect(page.locator('.feedback.shown')).toBeVisible();
  await expect(page.locator('.feedback.shown')).not.toBeEmpty();
  await expect(page.locator('.cheer-words')).toHaveCount(0);
  expect((await audioEvents(page)).length).toBe(mutedAudioCount);

  await headerControl.click();
  await expect(headerControl).toContainText('Sound on');
  await clearSlot(page, 'number-game', 1);
  await startAndOpenNumberGame(page, playerId, 1, 'easy');
  await expect(headerControl).toContainText('Sound on');
  const unmutedAudioCount = (await audioEvents(page)).length;
  await useReshuffle(page);
  await waitForMoreAudioEvents(page, unmutedAudioCount);
  const started = (await audioEvents(page)).slice(unmutedAudioCount);
  expect(started.some((event) => event.kind === 'tone')).toBe(true);
  expect(clipUrls(started)).toEqual([]);
  await expect(page.locator('.feedback.shown')).toBeVisible();
  await expect(page.locator('.cheer-words')).toHaveCount(0);
});
