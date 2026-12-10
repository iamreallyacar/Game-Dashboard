import { expect, test, type Page } from '@playwright/test';
import { createPlayer, resetGameData, uniquePlayerId } from './m2-helpers.js';
import { openSeededBlockGame } from './m4-helpers.js';

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5_000);
});

test.afterEach(() => {
  resetGameData();
});

const EMPTY_ROWS = Array.from({ length: 10 }, () => '..........');

interface Point {
  readonly x: number;
  readonly y: number;
}

function movesRequests(page: Page): string[] {
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/moves')) {
      requests.push(request.url());
    }
  });
  return requests;
}

async function slotCenter(page: Page, slotIndex: number): Promise<Point> {
  const slot = page.locator('li.slot').nth(slotIndex);
  await slot.scrollIntoViewIfNeeded();
  const box = await slot.boundingBox();
  if (box === null) {
    throw new Error(`The shape slot ${String(slotIndex + 1)} must be on screen`);
  }
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

test('SYS_20_a_wobbly_pointer_tap_on_a_block_slot_selects_it_once_without_deselecting', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Lena');
  await createPlayer(page, playerId);
  await openSeededBlockGame(page, {
    playerId,
    saveId: 'e23e4567-e89b-12d3-a456-426614174000',
    slots: ['square-2', 'single', 'single'],
    rows: EMPTY_ROWS,
    score: 0,
    linesCleared: 0,
  });
  const requests = movesRequests(page);
  const start = await slotCenter(page, 0);
  const wobbled = { x: start.x + 3, y: start.y + 2 };

  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(wobbled.x, wobbled.y, { steps: 2 });
  await expect(page.locator('.dragged-shape')).toHaveCount(0);
  await page.mouse.up();

  await expect(page.getByRole('button', { name: /^Slot 1:/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('button', { name: /^Row \d+, column \d+$/ })).toHaveCount(100);
  expect(requests).toHaveLength(0);
});

test('SYS_20_a_block_drag_released_off_the_board_cancels_without_selecting_or_saving', async ({
  page,
}, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Milo');
  await createPlayer(page, playerId);
  await openSeededBlockGame(page, {
    playerId,
    saveId: 'f23e4567-e89b-12d3-a456-426614174000',
    slots: ['square-2', 'single', 'single'],
    rows: EMPTY_ROWS,
    score: 0,
    linesCleared: 0,
  });
  const requests = movesRequests(page);
  const start = await slotCenter(page, 0);
  const offBoard = { x: 20, y: 20 };

  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(offBoard.x, offBoard.y, { steps: 8 });
  await expect(page.locator('.dragged-shape')).toHaveCount(1);
  await page.mouse.up();

  await expect(page.getByRole('button', { name: /^Slot 1:/ })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await expect(page.getByRole('button', { name: /^Row \d+, column \d+$/ })).toHaveCount(0);
  await expect(page.locator('.dragged-shape')).toHaveCount(0);
  expect(requests).toHaveLength(0);
});
