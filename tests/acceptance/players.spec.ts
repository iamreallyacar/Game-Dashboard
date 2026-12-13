import { expect, test, type Page } from '@playwright/test';

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5_000);
});

function uniqueName(prefix: string, projectName: string): string {
  return `${prefix}${projectName}`;
}

async function openNewGameSetup(page: Page, gamePath: string): Promise<void> {
  await page.goto(gamePath);
  await page.getByRole('button', { name: 'New Game' }).first().click();
  await expect(page.getByRole('heading', { name: 'Pick your player ID' })).toBeVisible();
}

async function createPlayerOnGamePage(page: Page, playerId: string): Promise<void> {
  await openNewGameSetup(page, '/games/number-game');
  await page.getByLabel('New player ID').fill(playerId);
  await page.getByRole('button', { name: 'Create and use' }).click();
  await expect(page.getByRole('heading', { name: new RegExp(`for ${playerId}`) })).toBeVisible();
}

test('REQ_2_1_a_new_player_can_be_created_and_picked_for_both_games', async ({
  page,
}, testInfo) => {
  const playerId = uniqueName('Sam', testInfo.project.name);
  await createPlayerOnGamePage(page, playerId);
  await openNewGameSetup(page, '/games/block-game');
  await expect(page.getByRole('button', { name: playerId })).toBeVisible();
  await page.getByRole('button', { name: playerId }).click();
  await expect(page.getByRole('heading', { name: new RegExp(`for ${playerId}`) })).toBeVisible();
});

test('REQ_2_2_a_taken_name_is_refused_in_another_letter_case', async ({ page }, testInfo) => {
  const playerId = uniqueName('Dana', testInfo.project.name);
  await createPlayerOnGamePage(page, playerId);
  await openNewGameSetup(page, '/games/number-game');
  await page.getByLabel('New player ID').fill(playerId.toLowerCase());
  await page.getByRole('button', { name: 'Create and use' }).click();
  await expect(page.getByRole('alert')).toContainText(/already taken|player-exists/i);
});

test('REQ_2_3_a_unicode_name_is_refused_in_another_letter_case', async ({ page }, testInfo) => {
  const playerId = uniqueName('Élodie', testInfo.project.name);
  await createPlayerOnGamePage(page, playerId);
  await openNewGameSetup(page, '/games/number-game');
  await page.getByLabel('New player ID').fill(playerId.toLowerCase());
  await page.getByRole('button', { name: 'Create and use' }).click();
  await expect(page.getByRole('alert')).toContainText(/already taken|player-exists/i);
});

test('REQ_2_4_a_player_created_on_one_device_can_be_picked_on_another', async ({
  page,
  browser,
}, testInfo) => {
  const playerId = uniqueName('Robin', testInfo.project.name);
  await createPlayerOnGamePage(page, playerId);
  const origin = new URL(page.url()).origin;
  const otherContext = await browser.newContext();
  const otherPage = await otherContext.newPage();
  try {
    await otherPage.goto(`${origin}/games/block-game`);
    await otherPage.getByRole('button', { name: 'New Game' }).first().click();
    const playerButton = otherPage.getByRole('button', { name: playerId });
    await expect(playerButton).toBeVisible();
    await playerButton.click();
    await expect(
      otherPage.getByRole('heading', { name: new RegExp(`for ${playerId}`) }),
    ).toBeVisible();
    await expect(otherPage.getByLabel(/password/i)).toHaveCount(0);
  } finally {
    await otherContext.close();
  }
});
