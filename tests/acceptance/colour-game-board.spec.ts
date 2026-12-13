import { expect, test, type Page } from '@playwright/test';
import {
  COLOUR_SAVE_ID,
  clearColourSlot,
  colourBoardLabels,
  seedColourSave,
  startColourGame,
} from './colour-game-helpers.js';
import { createPlayer, resetGameData, slotCard, uniquePlayerId } from './dashboard-helpers.js';

const PRESETS = {
  easy: { names: ['Red', 'Blue', 'Green'], symbols: ['●', '▲', '■'] },
  normal: { names: ['Red', 'Blue', 'Green', 'Yellow'], symbols: ['●', '▲', '■', '★'] },
  hard: {
    names: ['Red', 'Blue', 'Green', 'Yellow', 'Purple'],
    symbols: ['●', '▲', '■', '★', '◆'],
  },
} as const;

interface TileName {
  readonly colour: string;
  readonly row: number;
  readonly column: number;
}

function parseTileName(label: string): TileName {
  const match = /^(Red|Blue|Green|Yellow|Purple) filled [a-z]+, row (\d+) column (\d+)$/.exec(
    label,
  );
  if (match === null) {
    throw new Error(`Unexpected tile name: ${label}`);
  }
  return {
    colour: match[1] ?? '',
    row: Number(match[2]),
    column: Number(match[3]),
  };
}

async function tileLabels(page: Page): Promise<string[]> {
  return page
    .locator('.board button')
    .evaluateAll((tiles) => tiles.map((tile) => tile.getAttribute('aria-label') ?? ''));
}

function hasSideTouchingPair(tiles: readonly TileName[]): boolean {
  const byPosition = new Map(
    tiles.map((tile) => [`${String(tile.row)},${String(tile.column)}`, tile.colour]),
  );
  return tiles.some(
    (tile) =>
      byPosition.get(`${String(tile.row + 1)},${String(tile.column)}`) === tile.colour ||
      byPosition.get(`${String(tile.row)},${String(tile.column + 1)}`) === tile.colour,
  );
}

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5_000);
});

test.afterEach(() => {
  resetGameData();
});

test('REQ_1_1_SYS_1_dashboard_lists_number_block_and_colour_games_with_names_descriptions_and_links', async ({
  page,
}) => {
  await page.goto('/');
  for (const name of ['Number Game', 'Block Game', 'Colour Game']) {
    const heading = page.getByRole('heading', { name });
    await expect(heading).toBeVisible();
    await expect(heading).toBeInViewport();
    const card = page.getByRole('link', { name: new RegExp(name) });
    await expect(card).toBeVisible();
    await expect(card).toBeInViewport();
    const description = card.locator('p');
    await expect(description).not.toBeEmpty();
  }
});

test('REQ_1_2_REQ_1_3_SYS_1_selecting_the_colour_game_opens_its_page_and_the_title_returns_to_the_dashboard', async ({
  page,
}) => {
  await page.goto('/');
  const colourLink = page.getByRole('link', { name: /Colour Game/ });
  await expect(colourLink).toBeInViewport();
  await colourLink.click();
  await expect(page).toHaveURL(/\/games\/colour-game$/);
  const colourHeading = page.getByRole('heading', { name: 'Colour Game', level: 1 });
  await expect(colourHeading).toBeVisible();
  await expect(colourHeading).toBeInViewport();
  const title = page.getByRole('link', { name: 'Game Dashboard' });
  await expect(title).toBeVisible();
  await expect(title).toBeInViewport();
  await title.click();
  await expect(page).toHaveURL(/\/$/);
  for (const name of ['Number Game', 'Block Game', 'Colour Game']) {
    await expect(page.getByRole('heading', { name })).toBeVisible();
  }
});

test('SYS_25_compatibility_addresses_open_the_colour_game_page', async ({ page }) => {
  for (const path of [
    '/games/colour-game/new',
    '/games/colour-game/load',
    '/games/colour-game/high-scores',
  ]) {
    await page.goto(path);
    const heading = page.getByRole('heading', { name: 'Colour Game', level: 1 });
    await expect(heading).toBeVisible();
    await expect(heading).toBeInViewport();
    await expect(page.getByRole('link', { name: 'Game Dashboard' })).toBeInViewport();
  }
});

test('REQ_1_4_SYS_36_SYS_1_the_colour_game_page_needs_no_sideways_scrolling_and_its_controls_are_reachable', async ({
  page,
}) => {
  await page.goto('/games/colour-game');
  const heading = page.getByRole('heading', { name: 'Colour Game', level: 1 });
  await expect(heading).toBeVisible();
  await expect(heading).toBeInViewport();
  await expect(page.locator('main')).toBeVisible();
  const hasNoSidewaysScroll = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 1,
  );
  expect(hasNoSidewaysScroll, 'the Colour Game page must not scroll sideways').toBe(true);
  const newGame = page.getByRole('button', { name: 'New Game' }).first();
  await newGame.scrollIntoViewIfNeeded();
  await expect(newGame).toBeInViewport();
});

test('REQ_23_1_REQ_23_3_SYS_42_shows_a_full_10_by_10_board_with_grid_lines_and_a_side_touching_group', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Jade');
  await createPlayer(page, playerId);
  clearColourSlot(1);
  const started = await startColourGame(page, playerId, 1, 'normal');
  await page.goto(`/games/colour-game/slots/1/saves/${started.saveId}`);

  const board = page.locator('.board');
  await expect(board).toBeVisible();
  await expect(board).toBeInViewport();
  await expect(page.locator('.board button')).toHaveCount(100);
  const labels = await tileLabels(page);
  expect(labels).toHaveLength(100);
  const tiles = labels.map(parseTileName);
  expect(tiles.map((tile) => `${String(tile.row)},${String(tile.column)}`)).toHaveLength(
    new Set(tiles.map((tile) => `${String(tile.row)},${String(tile.column)}`)).size,
  );
  expect(hasSideTouchingPair(tiles)).toBe(true);

  const layout = await board.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      display: style.display,
      columnCount: style.gridTemplateColumns.split(' ').filter(Boolean).length,
      gap: style.gap,
    };
  });
  expect(layout.display).toBe('grid');
  expect(layout.columnCount).toBe(10);
  expect(layout.gap).not.toBe('0px');
});

test('REQ_23_2_REQ_23_4_SYS_42_uses_the_preset_colours_symbols_tooltips_and_legend', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Kai');
  await createPlayer(page, playerId);

  for (const difficulty of ['easy', 'normal', 'hard'] as const) {
    clearColourSlot(1);
    const started = await startColourGame(page, playerId, 1, difficulty);
    await page.goto(`/games/colour-game/slots/1/saves/${started.saveId}`);
    await expect(page.locator('.board')).toBeVisible();

    const tiles = (await tileLabels(page)).map(parseTileName);
    const shownNames = [...new Set(tiles.map((tile) => tile.colour))].sort();
    expect(shownNames).toEqual([...PRESETS[difficulty].names].sort());

    for (const button of await page.locator('.board button').all()) {
      const label = (await button.getAttribute('aria-label')) ?? '';
      const colourName = parseTileName(label).colour;
      await expect(button).toHaveAttribute('title', colourName);
    }

    const legend = page.locator('.colour-legend');
    await expect(legend).toBeVisible();
    await expect(legend).toBeInViewport();
    const legendText = await legend.locator('li').allTextContents();
    expect(legendText).toHaveLength(PRESETS[difficulty].names.length);
    for (const [index, name] of PRESETS[difficulty].names.entries()) {
      const text = legendText[index] ?? '';
      expect(text).toContain(name);
      expect(text).toContain(PRESETS[difficulty].symbols[index]);
    }
  }
});

test('REQ_23_5_SYS_36_SYS_42_offers_no_undo_shuffle_or_helper_and_needs_no_sideways_scrolling', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Lena');
  await createPlayer(page, playerId);
  clearColourSlot(1);
  const started = await startColourGame(page, playerId, 1, 'hard');
  await page.goto(`/games/colour-game/slots/1/saves/${started.saveId}`);
  await expect(page.locator('.board')).toBeVisible();

  for (const name of [/undo/i, /shuffle/i, /helper/i]) {
    await expect(page.getByRole('button', { name })).toHaveCount(0);
  }
  const hasNoSidewaysScroll = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 1,
  );
  expect(hasNoSidewaysScroll, 'the Colour Game play page must not scroll sideways').toBe(true);
  const firstTile = page.locator('.board button').first();
  await expect(firstTile).toBeInViewport();
});

test('REQ_2_1_REQ_3_2_REQ_3_7_REQ_3_9_SYS_2_SYS_3_starts_a_hard_colour_game_for_a_shared_player', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Colo');
  await createPlayer(page, playerId);
  clearColourSlot(1);

  await page.goto('/games/colour-game');
  await expect(page.getByText(/No finished games yet/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Save slots' })).toBeInViewport();
  await expect(page.getByRole('heading', { name: /^Slot \d+$/ })).toHaveCount(10);
  const newGame = page.getByRole('button', { name: 'New Game' }).first();
  await newGame.scrollIntoViewIfNeeded();
  await expect(newGame).toBeInViewport();
  await newGame.click();

  await expect(page.getByRole('heading', { name: 'Pick your player ID' })).toBeInViewport();
  await page.getByRole('button', { name: playerId }).click();
  await expect(page.getByText('Difficulty')).toBeVisible();
  const hard = page.getByRole('radio', { name: /Hard/ });
  await expect(hard).toBeInViewport();
  await hard.check();
  const start = page.getByRole('button', { name: 'Start game' });
  await expect(start).toBeInViewport();
  await start.click();

  await expect(page).toHaveURL(/\/games\/colour-game\/slots\/1\/saves\/[0-9a-f-]+$/);
  await expect(page.getByText(new RegExp(`played by ${playerId}`))).toBeVisible();
  const fields = page.locator('.status-bar dd');
  await expect(fields.nth(0)).toHaveText('0');
  await expect(fields.nth(1)).toHaveText('100');
  await expect(fields.nth(2)).toHaveText('Hard');
  await expect(page.locator('.board button')).toHaveCount(100);
  await expect(page.locator('.colour-legend li')).toHaveCount(5);
  await expect(page.locator('.board')).toBeInViewport();

  await page.goto('/games/colour-game');
  const slot = slotCard(page, 1);
  await slot.scrollIntoViewIfNeeded();
  await expect(slot).toBeInViewport();
  await expect(slot.getByText(playerId, { exact: true })).toBeVisible();
  await expect(slot.getByText('0', { exact: true })).toBeVisible();
  await expect(slot.getByText('Tiles left')).toBeVisible();
  await expect(slot.getByText('100', { exact: true })).toBeVisible();
  await expect(slot.getByText('Hard', { exact: true })).toBeVisible();
  await expect(slot.getByText('Last played')).toBeVisible();
});

test('REQ_3_8_SYS_3_SYS_8_lists_the_colour_save_summary_with_tiles_left_and_difficulty', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Faye');
  await createPlayer(page, playerId);
  clearColourSlot(1);
  clearColourSlot(2);
  seedColourSave(1, playerId, { score: 1450, difficulty: 'normal' });

  await page.goto('/games/colour-game');
  const firstSlot = slotCard(page, 1);
  await firstSlot.scrollIntoViewIfNeeded();
  await expect(firstSlot).toBeInViewport();
  await expect(firstSlot.getByText(playerId, { exact: true })).toBeVisible();
  await expect(firstSlot.getByText('1450', { exact: true })).toBeVisible();
  await expect(firstSlot.getByText('Tiles left')).toBeVisible();
  await expect(firstSlot.getByText('100', { exact: true })).toBeVisible();
  await expect(firstSlot.getByText('Normal', { exact: true })).toBeVisible();
  await expect(firstSlot.getByText('Last played')).toBeVisible();
  await expect(firstSlot.getByText(/12\/3\/2026/)).toBeVisible();
  await expect(slotCard(page, 2).getByText('Empty')).toBeVisible();
});

test('REQ_4_5_SYS_4_SYS_36_opens_the_same_colour_board_score_tiles_left_and_difficulty_on_another_device', async ({
  page,
  browser,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Gwen');
  await createPlayer(page, playerId);
  clearColourSlot(1);
  seedColourSave(1, playerId, { score: 1450, difficulty: 'normal' });
  const path = `/games/colour-game/slots/1/saves/${COLOUR_SAVE_ID}`;

  await page.goto(path);
  await expect(page.getByText(new RegExp(`played by ${playerId}`))).toBeVisible();
  await expect(page.locator('.status-bar dd').nth(0)).toHaveText('1450');
  await expect(page.locator('.status-bar dd').nth(1)).toHaveText('100');
  await expect(page.locator('.status-bar dd').nth(2)).toHaveText('Normal');
  await expect(
    page.getByRole('button', { name: 'Red filled circle, row 1 column 1', exact: true }),
  ).toBeVisible();
  const labels = await colourBoardLabels(page);
  expect(labels).toHaveLength(100);

  const origin = new URL(page.url()).origin;
  const otherDevice = await browser.newContext({
    baseURL: origin,
    viewport: { width: 1280, height: 800 },
  });
  try {
    const otherPage = await otherDevice.newPage();
    await otherPage.goto(path);
    await expect(otherPage.locator('.status-bar dd').nth(0)).toHaveText('1450');
    await expect(otherPage.locator('.status-bar dd').nth(1)).toHaveText('100');
    await expect(otherPage.locator('.status-bar dd').nth(2)).toHaveText('Normal');
    expect(await colourBoardLabels(otherPage)).toEqual(labels);
  } finally {
    await otherDevice.close();
  }
});

test('REQ_7_1_SYS_28_deleting_a_colour_save_empties_only_that_slot', async ({ page }, testInfo) => {
  const sam = uniquePlayerId(testInfo, 'Hana');
  const alex = uniquePlayerId(testInfo, 'Ivan');
  await createPlayer(page, sam);
  await createPlayer(page, alex);
  clearColourSlot(1);
  clearColourSlot(2);
  seedColourSave(1, sam, { saveId: COLOUR_SAVE_ID });
  seedColourSave(2, alex, { saveId: '523e4567-e89b-12d3-a456-426614174000' });

  await page.goto('/games/colour-game');
  const firstSlot = slotCard(page, 1);
  await firstSlot.scrollIntoViewIfNeeded();
  page.once('dialog', (dialog) => {
    void dialog.accept();
  });
  await firstSlot.getByRole('button', { name: 'Delete' }).click();
  await expect(firstSlot.getByText('Empty')).toBeVisible();
  const secondSlot = slotCard(page, 2);
  await secondSlot.scrollIntoViewIfNeeded();
  await expect(secondSlot.getByText(alex, { exact: true })).toBeVisible();
  await expect(secondSlot.getByRole('button', { name: 'Continue' })).toBeVisible();
});
