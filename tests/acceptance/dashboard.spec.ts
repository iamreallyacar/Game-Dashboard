import { expect, test } from './fixture.js';
import { seedBlockResult } from './block-game-helpers.js';
import { seedColourResult } from './colour-game-helpers.js';
import {
  createPlayer,
  deleteResultsForPlayer,
  resetGameData,
  uniquePlayerId,
  withDatabase,
} from './dashboard-helpers.js';
import { seedNumberResultWithCategory } from './number-game-helpers.js';

test('REQ_1_1_SYS_1_dashboard_lists_both_games_with_names_and_descriptions', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Number Game' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Block Game' })).toBeVisible();
  await expect(page.getByText(/Clear pairs of numbers/)).toBeVisible();
  await expect(page.getByText(/Drag shapes onto the board/)).toBeVisible();
});

test('REQ_1_2_SYS_1_selecting_the_number_game_opens_its_page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /Number Game/ }).click();
  await expect(page).toHaveURL(/\/games\/number-game$/);
  await expect(page.getByRole('heading', { name: 'Number Game', level: 1 })).toBeVisible();
});

test('REQ_1_3_SYS_1_the_site_title_returns_to_the_dashboard_from_each_game', async ({ page }) => {
  for (const gamePath of ['/games/number-game', '/games/block-game']) {
    await page.goto(gamePath);
    await page.getByRole('link', { name: 'Game Dashboard' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: 'Number Game' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Block Game' })).toBeVisible();
  }
});

test('SYS_1_unknown_game_and_path_show_the_not_found_page_with_a_dashboard_link', async ({
  page,
}) => {
  for (const path of ['/games/unknown-game', '/unknown/path']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Go to the dashboard' })).toBeVisible();
  }
});

test('SYS_25_compatibility_addresses_open_the_game_page', async ({ page }) => {
  for (const [path, heading] of [
    ['/games/number-game/new', 'Number Game'],
    ['/games/number-game/load', 'Number Game'],
    ['/games/number-game/high-scores', 'Number Game'],
    ['/games/block-game/new', 'Block Game'],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible();
  }
});

test('SYS_36_dashboard_and_game_pages_load_without_sideways_scrolling', async ({ page }) => {
  for (const path of ['/', '/games/number-game', '/games/block-game']) {
    await page.goto(path);
    await expect(page.locator('main')).toBeVisible();
    const hasNoSidewaysScroll = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    );
    expect(hasNoSidewaysScroll, `${path} must not scroll sideways`).toBe(true);
  }
});

test('SYS_35_pages_show_no_sign_in_or_password_controls', async ({ page }) => {
  for (const path of ['/', '/games/number-game']) {
    await page.goto(path);
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
    await expect(page.getByText(/sign in/i)).toHaveCount(0);
    await expect(page.getByText(/password/i)).toHaveCount(0);
  }
});

test('REQ_1_4_populated_leaderboards_and_long_player_ids_fit_without_sideways_scrolling', async ({
  page,
}, testInfo) => {
  const shortPlayer = uniquePlayerId(testInfo, 'Sam');
  const suffix = String(Date.now()).slice(-4);
  const longPlayer = `W${'W'.repeat(18)}${testInfo.project.name === 'phone' ? 'P' : 'L'}${suffix}`;

  await createPlayer(page, shortPlayer);
  await createPlayer(page, longPlayer);
  seedNumberResultWithCategory(shortPlayer, 840, 'normal', '2026-12-11T12:00:00.000Z');
  seedNumberResultWithCategory(longPlayer, 620, 'hard', '2026-12-10T12:00:00.000Z');
  seedBlockResult(shortPlayer, 420, 17, '2026-12-11T12:00:00.000Z');
  seedColourResult(shortPlayer, 1450, 'normal', 4, '2026-12-11T12:00:00.000Z');

  try {
    for (const path of ['/games/number-game', '/games/block-game', '/games/colour-game']) {
      await page.goto(path);
      await expect(page.locator('tbody tr').first()).toBeVisible();
      const metrics = await page.evaluate(() => {
        const scroll = document.querySelector('.table-scroll');
        const cells = [...document.querySelectorAll('table th, table td')];
        const maxCellRight = Math.max(...cells.map((cell) => cell.getBoundingClientRect().right));
        return {
          docScrollWidth: document.documentElement.scrollWidth,
          bodyScrollWidth: document.body.scrollWidth,
          innerWidth: window.innerWidth,
          tableScrollWidth: scroll?.scrollWidth ?? 0,
          tableClientWidth: scroll?.clientWidth ?? 0,
          maxCellRight,
        };
      });
      expect(
        metrics.docScrollWidth,
        `${path} document must not scroll sideways`,
      ).toBeLessThanOrEqual(metrics.innerWidth + 1);
      expect(
        metrics.bodyScrollWidth,
        `${path} body must not clip horizontally`,
      ).toBeLessThanOrEqual(metrics.innerWidth + 1);
      expect(
        metrics.tableScrollWidth,
        `${path} leaderboard table must not scroll sideways`,
      ).toBeLessThanOrEqual(metrics.tableClientWidth + 1);
      expect(
        metrics.maxCellRight,
        `${path} leaderboard cells must stay inside the viewport`,
      ).toBeLessThanOrEqual(metrics.innerWidth + 1);
    }

    await page.goto('/games/block-game');
    await page.getByLabel('Personal bests of').selectOption(longPlayer);
    await expect(
      page.getByText(new RegExp(`${longPlayer} has no finished games yet`)),
    ).toBeVisible();
    const personalBestOverflow = await page.evaluate((playerId) => {
      const notice = [...document.querySelectorAll('p')].find((el) =>
        el.textContent.includes(playerId),
      );
      return notice === undefined
        ? null
        : {
            scrollWidth: notice.scrollWidth,
            clientWidth: notice.clientWidth,
            right: notice.getBoundingClientRect().right,
            innerWidth: window.innerWidth,
          };
    }, longPlayer);
    expect(personalBestOverflow).not.toBeNull();
    expect(personalBestOverflow?.scrollWidth ?? 0).toBeLessThanOrEqual(
      (personalBestOverflow?.clientWidth ?? 0) + 1,
    );
    expect(personalBestOverflow?.right ?? 0).toBeLessThanOrEqual(
      (personalBestOverflow?.innerWidth ?? 0) + 1,
    );

    await page.getByRole('button', { name: 'New Game' }).first().click();
    const longPlayerButton = page.getByRole('button', { name: longPlayer, exact: true });
    await expect(longPlayerButton).toBeVisible();
    const pickerMetrics = await longPlayerButton.evaluate((button) => ({
      right: button.getBoundingClientRect().right,
      innerWidth: window.innerWidth,
      bodyScrollWidth: document.body.scrollWidth,
    }));
    expect(pickerMetrics.right).toBeLessThanOrEqual(pickerMetrics.innerWidth + 1);
    expect(pickerMetrics.bodyScrollWidth).toBeLessThanOrEqual(pickerMetrics.innerWidth + 1);

    await longPlayerButton.click();
    const setupHeading = page.getByRole('heading', { name: new RegExp(`for ${longPlayer}`) });
    await expect(setupHeading).toBeVisible();
    const headingMetrics = await setupHeading.evaluate((heading) => ({
      scrollWidth: heading.scrollWidth,
      clientWidth: heading.clientWidth,
      right: heading.getBoundingClientRect().right,
      innerWidth: window.innerWidth,
    }));
    expect(headingMetrics.scrollWidth).toBeLessThanOrEqual(headingMetrics.clientWidth + 1);
    expect(headingMetrics.right).toBeLessThanOrEqual(headingMetrics.innerWidth + 1);
  } finally {
    deleteResultsForPlayer(shortPlayer);
    deleteResultsForPlayer(longPlayer);
    resetGameData();
    withDatabase((database) => {
      database
        .prepare('DELETE FROM players WHERE player_id IN (?, ?)')
        .run(shortPlayer, longPlayer);
    });
  }
});
