import { expect, test } from '@playwright/test';
import {
  BROKEN_SAVE_ID,
  OTHER_SAVE_ID,
  SAVE_ID,
  SEED_DEVICE,
  clearSlot,
  resetGameData,
  corruptNumberSave,
  createPlayer,
  openPlayPage,
  seedNumberResult,
  seedNumberSave,
  seedUnreadableNumberResult,
  startNumberGame,
  uniquePlayerId,
  withDatabase,
} from './m2-helpers.js';

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5_000);
});

test.afterEach(() => {
  resetGameData();
});

function slotCard(page: import('@playwright/test').Page, slotNumber: number) {
  return page.locator('li.slot', {
    has: page.getByRole('heading', { name: `Slot ${String(slotNumber)}`, exact: true }),
  });
}

test('REQ_7_1_deleting_a_save_empties_only_its_own_slot', async ({ page }, testInfo) => {
  const owner = uniquePlayerId(testInfo, 'Abe');
  const other = uniquePlayerId(testInfo, 'Bea');
  await createPlayer(page, owner);
  await createPlayer(page, other);
  await clearSlot(page, 'number-game', 1);
  await clearSlot(page, 'number-game', 2);
  seedNumberSave(1, owner, { savedId: SAVE_ID });
  seedNumberSave(2, other, { savedId: OTHER_SAVE_ID });

  page.on('dialog', (dialog) => dialog.accept());
  await page.goto('/games/number-game');
  await slotCard(page, 1).getByRole('button', { name: 'Delete' }).click();
  await expect(slotCard(page, 1).getByText('Empty')).toBeVisible();
  await expect(slotCard(page, 2).getByText(other, { exact: true })).toBeVisible();
  await clearSlot(page, 'number-game', 2);
});

test('REQ_7_2_a_save_held_by_another_device_can_be_deleted', async ({ page }, testInfo) => {
  const owner = uniquePlayerId(testInfo, 'Cara');
  await createPlayer(page, owner);
  await clearSlot(page, 'number-game', 1);
  seedNumberSave(1, owner, { savedId: SAVE_ID, lockedDeviceId: SEED_DEVICE['x-device-id'] });

  page.on('dialog', (dialog) => dialog.accept());
  await page.goto('/games/number-game');
  await slotCard(page, 1).getByRole('button', { name: 'Delete' }).click();
  await expect(slotCard(page, 1).getByText('Empty')).toBeVisible();
});

test('REQ_7_3_an_old_link_opens_no_game_and_changes_no_lock', async ({ page }, testInfo) => {
  const owner = uniquePlayerId(testInfo, 'Dara');
  await createPlayer(page, owner);
  await clearSlot(page, 'number-game', 1);
  seedNumberSave(1, owner, { savedId: SAVE_ID });
  await clearSlot(page, 'number-game', 1);
  const started = await startNumberGame(page, owner, 1);

  await openPlayPage(page, 'number-game', 1, SAVE_ID);
  await expect(page.getByRole('heading', { name: 'This game is over' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Save Slots' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Dashboard', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /reload/i })).toHaveCount(0);

  const move = await page.request.post(
    `/api/games/number-game/slots/1/saves/${started.saveId}/moves`,
    { headers: SEED_DEVICE, data: { move: { type: 'hint' }, moveNumber: 0 } },
  );
  expect(move.status()).toBe(200);
  await clearSlot(page, 'number-game', 1);
});

test('REQ_7_4_a_link_that_names_only_a_slot_opens_no_game', async ({ page }) => {
  await page.goto('/games/number-game/slots/1');
  await expect(page.getByRole('heading', { name: /link no longer opens a game/ })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Save Slots' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Dashboard', exact: true })).toBeVisible();
});

test('REQ_7_5_a_stale_slot_list_cannot_delete_a_newer_game', async ({ page }, testInfo) => {
  const owner = uniquePlayerId(testInfo, 'Eli');
  const newer = uniquePlayerId(testInfo, 'Flo');
  await createPlayer(page, owner);
  await createPlayer(page, newer);
  await clearSlot(page, 'number-game', 1);
  seedNumberSave(1, owner, { savedId: SAVE_ID });

  await page.goto('/games/number-game');
  await expect(slotCard(page, 1).getByText(owner, { exact: true })).toBeVisible();

  await clearSlot(page, 'number-game', 1);
  const started = await startNumberGame(page, newer, 1);
  expect(started.playerId).toBe(newer);

  page.on('dialog', (dialog) => dialog.accept());
  await slotCard(page, 1).getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('alert')).toContainText(/Could not delete the save/);
  const listed = await page.request.get('/api/games/number-game/slots');
  const body = (await listed.json()) as { slots: { save: { saveId: string } | null }[] };
  expect(body.slots[0]?.save?.saveId).toBe(started.saveId);
  await clearSlot(page, 'number-game', 1);
});

test('REQ_8_1_a_broken_save_is_shown_beside_readable_slots', async ({ page }, testInfo) => {
  const owner = uniquePlayerId(testInfo, 'Gia');
  const brokenOwner = uniquePlayerId(testInfo, 'Hal');
  await createPlayer(page, owner);
  await createPlayer(page, brokenOwner);
  for (const slotNumber of [1, 2, 3]) {
    await clearSlot(page, 'number-game', slotNumber);
  }
  seedNumberSave(1, owner, { savedId: SAVE_ID, score: 30 });
  seedNumberSave(2, brokenOwner, { savedId: BROKEN_SAVE_ID });
  corruptNumberSave(BROKEN_SAVE_ID);
  seedNumberSave(3, owner, { savedId: OTHER_SAVE_ID, score: 20 });

  await page.goto('/games/number-game');
  await expect(slotCard(page, 1).getByText(owner, { exact: true })).toBeVisible();
  await expect(slotCard(page, 1).getByText('30', { exact: true })).toBeVisible();
  await expect(slotCard(page, 1).getByText('Stage')).toBeVisible();
  await expect(slotCard(page, 1).getByText('1', { exact: true })).toBeVisible();
  await expect(slotCard(page, 1).getByText('Normal', { exact: true })).toBeVisible();
  await expect(slotCard(page, 1).getByText('Last played')).toBeVisible();
  await expect(slotCard(page, 2).getByText(brokenOwner, { exact: true })).toBeVisible();
  await expect(slotCard(page, 2).getByText(/broken/i)).toBeVisible();
  await expect(slotCard(page, 2).getByText('Last played')).toBeVisible();
  await expect(slotCard(page, 2).getByRole('button', { name: 'Continue' })).toHaveCount(0);
  await expect(slotCard(page, 3).getByText(owner, { exact: true })).toBeVisible();
  await expect(slotCard(page, 3).getByText('20', { exact: true })).toBeVisible();
  await expect(slotCard(page, 3).getByText('Stage')).toBeVisible();
  await expect(slotCard(page, 3).getByText('1', { exact: true })).toBeVisible();
  await expect(slotCard(page, 3).getByText('Normal', { exact: true })).toBeVisible();
  await expect(slotCard(page, 3).getByText('Last played')).toBeVisible();
  for (const slotNumber of [1, 2, 3]) {
    await clearSlot(page, 'number-game', slotNumber);
  }
});

test('REQ_8_2_deleting_a_broken_save_leaves_the_other_slots_alone', async ({ page }, testInfo) => {
  const owner = uniquePlayerId(testInfo, 'Ivy');
  const brokenOwner = uniquePlayerId(testInfo, 'Jon');
  await createPlayer(page, owner);
  await createPlayer(page, brokenOwner);
  for (const slotNumber of [1, 2]) {
    await clearSlot(page, 'number-game', slotNumber);
  }
  seedNumberSave(1, owner, { savedId: SAVE_ID, score: 30 });
  seedNumberSave(2, brokenOwner, { savedId: BROKEN_SAVE_ID });
  corruptNumberSave(BROKEN_SAVE_ID);

  page.on('dialog', (dialog) => dialog.accept());
  await page.goto('/games/number-game');
  await slotCard(page, 2).getByRole('button', { name: 'Delete' }).click();
  await expect(slotCard(page, 2).getByText('Empty')).toBeVisible();
  await expect(slotCard(page, 1).getByText('30', { exact: true })).toBeVisible();
  await clearSlot(page, 'number-game', 1);
});

test('REQ_8_3_an_unreadable_high_score_is_left_out_in_score_order', async ({ page }, testInfo) => {
  const playerId = uniquePlayerId(testInfo, 'Kai');
  await createPlayer(page, playerId);
  seedNumberResult(playerId, 30, '2026-01-01T00:00:00.000Z');
  seedNumberResult(playerId, 20, '2026-01-02T00:00:00.000Z');
  seedNumberResult(playerId, 10, '2026-01-03T00:00:00.000Z');
  seedUnreadableNumberResult(playerId, 25, '2026-01-04T00:00:00.000Z');

  await page.goto('/games/number-game');
  const rows = page.locator('tbody tr');
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(0)).toContainText('30');
  await expect(rows.nth(1)).toContainText('20');
  await expect(rows.nth(2)).toContainText('10');
  await expect(page.getByRole('cell', { name: '25', exact: true })).toHaveCount(0);
  withDatabase((database) => {
    database.prepare('DELETE FROM high_score_players WHERE player_id = ?').run(playerId);
    database
      .prepare(
        'DELETE FROM high_scores WHERE game_id = ? AND high_score_id NOT IN (SELECT high_score_id FROM high_score_players)',
      )
      .run('number-game');
  });
});
