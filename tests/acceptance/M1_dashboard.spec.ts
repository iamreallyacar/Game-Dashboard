import { expect, test } from '@playwright/test';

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
