import { expect, test } from '@playwright/test';

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5_000);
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
