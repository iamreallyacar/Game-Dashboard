import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import type { Locator, Page, TestInfo } from '@playwright/test';
import { openDatabase } from '../../apps/server/src/database/open-database.js';

export const DATA_DIR = join(
  process.cwd(),
  '.playwright-data',
  `w${process.env['TEST_PARALLEL_INDEX'] ?? '0'}`,
);
export const SEED_DEVICE = { 'x-device-id': 'seed-device-aaaa' };
export const OTHER_DEVICE = { 'x-device-id': 'other-device-bbbb' };
export const SAVE_ID = '123e4567-e89b-12d3-a456-426614174000';
export const BROKEN_SAVE_ID = '223e4567-e89b-12d3-a456-426614174000';
export const OTHER_SAVE_ID = '323e4567-e89b-12d3-a456-426614174000';

export interface StartedSave {
  readonly saveId: string;
  readonly slotNumber: number;
  readonly playerId: string;
  readonly state: { readonly cells?: readonly (number | null)[] };
}

export function uniquePlayerId(testInfo: TestInfo, prefix: string): string {
  const project = testInfo.project.name === 'phone' ? 'P' : 'L';
  return `${prefix}${project}${String(Date.now()).slice(-5)}`;
}

export function withDatabase<T>(work: (database: DatabaseSync) => T): T {
  const database = openDatabase(DATA_DIR);
  database.exec('PRAGMA busy_timeout = 5000');
  try {
    return work(database);
  } finally {
    database.close();
  }
}

export function resetGameData(): void {
  withDatabase((database) => {
    database.exec('DELETE FROM high_scores');
    database.exec('DELETE FROM save_slots');
  });
}

export async function createPlayer(page: Page, playerId: string): Promise<void> {
  const response = await page.request.post('/api/players', { data: { playerId } });
  if (response.status() !== 201 && response.status() !== 409) {
    throw new Error(
      `Could not create player: ${String(response.status())} ${await response.text()}`,
    );
  }
}

export async function clearSlot(page: Page, gameId: string, slotNumber: number): Promise<void> {
  const response = await page.request.get(`/api/games/${gameId}/slots`);
  const body = (await response.json()) as {
    slots: { slotNumber: number; save: { saveId: string } | null }[];
  };
  const slot = body.slots.find((entry) => entry.slotNumber === slotNumber);
  if (slot?.save != null) {
    await page.request.delete(
      `/api/games/${gameId}/slots/${String(slotNumber)}/saves/${slot.save.saveId}`,
    );
  }
}

export async function firstEmptySlot(page: Page, gameId: string): Promise<number> {
  const response = await page.request.get(`/api/games/${gameId}/slots`);
  const body = (await response.json()) as {
    slots: { slotNumber: number; save: unknown }[];
  };
  const empty = body.slots.find((slot) => slot.save === null);
  if (empty === undefined) {
    throw new Error(`No empty ${gameId} slot`);
  }
  return empty.slotNumber;
}

export async function openPlayPage(
  page: Page,
  gameId: string,
  slotNumber: number,
  saveId: string,
): Promise<void> {
  await page.goto(`/games/${gameId}/slots/${String(slotNumber)}/saves/${saveId}`);
}

export function slotCard(page: Page, slotNumber: number): Locator {
  return page.locator('li.slot', {
    has: page.getByRole('heading', { name: `Slot ${String(slotNumber)}`, exact: true }),
  });
}

export function deleteResultsForPlayer(playerId: string): void {
  withDatabase((database) => {
    database
      .prepare(
        'DELETE FROM high_scores WHERE high_score_id IN (SELECT high_score_id FROM high_score_players WHERE player_id = ?)',
      )
      .run(playerId);
  });
}
