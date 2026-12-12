import { expect, test, type Page } from '@playwright/test';
import { createPlayer, resetGameData, uniquePlayerId } from './m2-helpers.js';
import { clearColourSlot, startColourGame } from './m9-helpers.js';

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
