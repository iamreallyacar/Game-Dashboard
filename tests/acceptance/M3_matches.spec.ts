import { expect, test } from '@playwright/test';
import {
  clearSlot,
  createPlayer,
  firstEmptySlot,
  resetGameData,
  uniquePlayerId,
} from './m2-helpers.js';
import {
  cellName,
  clickBoardCells,
  expectBoardAndScores,
  openSeededNumberGame,
  readNumberBoard,
  startAndOpenNumberGame,
} from './m3-helpers.js';

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5_000);
});

test.afterEach(() => {
  resetGameData();
});

async function clickIndexes(page: import('@playwright/test').Page, indexes: readonly number[]) {
  const board = await readNumberBoard(page);
  await clickBoardCells(page, board.cells, indexes);
}

test('REQ_10_1_a_number_game_starts_with_a_ten_by_ten_numbered_board_and_grid_lines', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Ada');
  await createPlayer(page, playerId);
  const slotNumber = await firstEmptySlot(page, 'number-game');
  try {
    await startAndOpenNumberGame(page, playerId, slotNumber, 'normal');
    await expect(page.locator('.board button.cell')).toHaveCount(100);
    const board = await readNumberBoard(page);
    expect(board.rows).toBe(10);
    expect(board.cells).toHaveLength(100);
    expect(board.cells.every((cell) => cell !== null && cell >= 1 && cell <= 9)).toBe(true);
    const lastDigit = board.cells[99];
    if (lastDigit === null || lastDigit === undefined) {
      throw new Error('The starting board must fill its last cell');
    }
    await expect(
      page.getByRole('button', { name: cellName(99, lastDigit), exact: true }),
    ).toBeVisible();
    const grid = await page.locator('.board').evaluate((element) => {
      const style = getComputedStyle(element);
      return { columns: style.gridTemplateColumns, gap: style.gap };
    });
    expect(grid.columns.trim().split(/\s+/)).toHaveLength(10);
    expect(grid.gap).not.toBe('0px');
  } finally {
    await clearSlot(page, 'number-game', slotNumber);
  }
});

test('REQ_10_2_a_pair_that_adds_up_to_ten_clears_and_scores_ten', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Bea');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['.3..7....1'], { playerId });
  await clickIndexes(page, [1, 4]);
  await expectBoardAndScores(page, ['.........1'], '10');
});

test('REQ_10_3_two_equal_numbers_clear_and_score_ten', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Cai');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['1.........', '4..4....1.'], { playerId });
  await clickIndexes(page, [10, 13]);
  await expect(page.locator('.status-bar dd').first()).toHaveText('10');
  await expect(page.getByRole('button', { name: 'Row 2, column 1: 4', exact: true })).toHaveCount(
    0,
  );
});

test('REQ_10_4_two_equal_fives_clear_and_score_ten', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Dee');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['1........1', '2........2', '.5...5...1'], { playerId });
  await clickIndexes(page, [21, 25]);
  await expect(page.locator('.status-bar dd').first()).toHaveText('10');
  await expect(page.getByRole('button', { name: 'Row 3, column 2: 5', exact: true })).toHaveCount(
    0,
  );
  await expect(page.getByRole('button', { name: 'Row 3, column 6: 5', exact: true })).toHaveCount(
    0,
  );
});

test('REQ_10_5_a_wrong_pair_does_not_clear_resets_the_selection_and_flashes_both_cells', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Eve');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['3..6....1.'], { playerId });
  await clickIndexes(page, [0, 3]);
  await expect(page.getByText('Those numbers are not equal and do not add up to 10')).toBeVisible();
  await expect(page.locator('.rejected')).toHaveCount(2);
  await expect(page.locator('.status-bar dd').first()).toHaveText('0');
  await expect(page.locator('.board button.cell')).toHaveCount(3);
  await expect(
    page.getByRole('button', { name: 'Row 1, column 1: 3', exact: true }),
  ).toHaveAttribute('aria-pressed', 'false');
});

test('REQ_10_6_selecting_the_same_number_again_deselects_it', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Fay');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['3........1'], { playerId });
  const cell = page.getByRole('button', { name: 'Row 1, column 1: 3', exact: true });
  await cell.click();
  await expect(cell).toHaveAttribute('aria-pressed', 'true');
  await cell.click();
  await expect(cell).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.status-bar dd').first()).toHaveText('0');
  await expect(page.locator('.board button.cell')).toHaveCount(2);
});

test('REQ_10_7_a_starting_board_can_be_cleared_without_add_numbers', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Gus');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['11........', '22........'], { playerId });
  await clickIndexes(page, [0, 1]);
  await expect(page.getByRole('button', { name: /^Add Numbers \(5 left\)$/ })).toBeVisible();
  await clickIndexes(page, [0, 1]);
  await expect(page.locator('.status-bar dd').nth(1)).toHaveText('2');
  await expect(page.locator('.board button.cell')).toHaveCount(100);
  await expect(page.getByRole('button', { name: /^Add Numbers \(5 left\)$/ })).toBeVisible();
});

test('REQ_11_1_a_pair_clears_across_a_row', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Hal');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['2..8....1.'], { playerId });
  await clickIndexes(page, [0, 3]);
  await expect(page.locator('.status-bar dd').first()).toHaveText('10');
  await expect(page.getByRole('button', { name: 'Row 1, column 1: 2', exact: true })).toHaveCount(
    0,
  );
});

test('REQ_11_2_a_pair_clears_across_a_column', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Ira');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['.3.......1', '1.........', '2.........', '.7.......1'], {
    playerId,
  });
  await clickIndexes(page, [1, 31]);
  await expect(page.locator('.status-bar dd').first()).toHaveText('10');
});

test('REQ_11_3_a_pair_clears_across_a_diagonal', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Jo');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['4........1', '1.........', '..6......1'], { playerId });
  await clickIndexes(page, [0, 22]);
  await expect(page.locator('.status-bar dd').first()).toHaveText('10');
});

test('REQ_11_4_a_pair_clears_across_the_end_of_a_row_into_the_next_rows_start', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Kip');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['1.....3...', '.7.......1'], { playerId });
  await clickIndexes(page, [6, 11]);
  await expect(page.locator('.status-bar dd').first()).toHaveText('10');
});

test('REQ_11_5_a_blocked_diagonal_does_not_clear', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Lee');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['2........1', '.5........', '..8.......'], { playerId });
  await clickIndexes(page, [0, 22]);
  await expect(page.getByText('Those numbers cannot see each other')).toBeVisible();
  await expect(page.locator('.status-bar dd').first()).toHaveText('0');
  await expect(page.locator('.board button.cell')).toHaveCount(4);
});

test('REQ_11_6_a_blocked_row_does_not_clear', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Mia');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['456.....1.'], { playerId });
  await clickIndexes(page, [0, 2]);
  await expect(page.getByText('Those numbers cannot see each other')).toBeVisible();
  await expect(page.locator('.status-bar dd').first()).toHaveText('0');
});

test('REQ_11_7_a_blocked_reading_order_pair_does_not_clear', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Noa');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['......3.1.', '.7.......1'], { playerId });
  await clickIndexes(page, [6, 11]);
  await expect(page.getByText('Those numbers cannot see each other')).toBeVisible();
  await expect(page.locator('.status-bar dd').first()).toHaveText('0');
});

test('SYS_11_a_diagonal_at_the_board_edge_does_not_wrap_to_the_next_row', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Oli');
  await createPlayer(page, playerId);
  await openSeededNumberGame(page, ['.........3', '..1.......', '.7.......1'], { playerId });
  await clickIndexes(page, [9, 21]);
  await expect(page.getByText('Those numbers cannot see each other')).toBeVisible();
  await expect(page.locator('.status-bar dd').first()).toHaveText('0');
});
