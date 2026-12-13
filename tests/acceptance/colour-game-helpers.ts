import { expect, type Page } from '@playwright/test';
import type { ColourId, DifficultyId, GameState as ColourGameState } from '@local/colour-game';
import {
  COLOUR_SAVE_ID,
  FIXED_PLAYED_AT,
  colourCellsFromRows,
  colourGameResult,
  colourGameState,
  colourStateFromRows,
  colourTileLabel,
  colourTileLabels,
  insertColourSave,
  insertResult,
} from '../helpers/game-fixtures.js';
import { SEED_DEVICE, withDatabase } from './dashboard-helpers.js';

export { COLOUR_SAVE_ID };
export const COLOUR_SEED_DEVICE = SEED_DEVICE;

export interface StartedColourSave {
  readonly saveId: string;
  readonly slotNumber: number;
  readonly playerId: string;
  readonly state: ColourGameState;
}

export async function startColourGame(
  page: Page,
  playerId: string,
  slotNumber: number,
  difficulty: 'easy' | 'normal' | 'hard',
): Promise<StartedColourSave> {
  const response = await page.request.post(`/api/games/colour-game/slots/${String(slotNumber)}`, {
    headers: COLOUR_SEED_DEVICE,
    data: { playerId, options: { difficulty } },
  });
  if (response.status() !== 201) {
    throw new Error(`Could not start Colour Game: ${await response.text()}`);
  }
  return (await response.json()) as StartedColourSave;
}

export function clearColourSlot(slotNumber: number): void {
  withDatabase((database) => {
    database
      .prepare('DELETE FROM save_slots WHERE game_id = ? AND slot_number = ?')
      .run('colour-game', slotNumber);
  });
}

export function seedColourSave(
  slotNumber: number,
  playerId: string,
  options: {
    readonly score?: number;
    readonly difficulty?: 'easy' | 'normal' | 'hard';
    readonly saveId?: string;
    readonly lastPlayedAt?: string;
    readonly lockedDeviceId?: string;
    readonly state?: ColourGameState;
  } = {},
): string {
  return withDatabase((database) =>
    insertColourSave(database, {
      slotNumber,
      playerId,
      saveId: options.saveId ?? COLOUR_SAVE_ID,
      lastPlayedAt: options.lastPlayedAt ?? FIXED_PLAYED_AT,
      lockedDeviceId: options.lockedDeviceId ?? 'seed-device-aaaa',
      state:
        options.state ??
        colourGameState({
          score: options.score ?? 0,
          difficulty: options.difficulty ?? 'normal',
        }),
    }),
  );
}

export interface SeedColourBoardOptions {
  readonly slotNumber?: number;
  readonly score?: number;
  readonly difficulty?: DifficultyId;
  readonly saveId?: string;
}

export function seedColourBoard(
  playerId: string,
  rows: readonly string[],
  options: SeedColourBoardOptions = {},
): string {
  clearColourSlot(options.slotNumber ?? 1);
  return seedColourSave(options.slotNumber ?? 1, playerId, {
    state: colourStateFromRows(rows, {
      score: options.score ?? 0,
      difficulty: options.difficulty ?? 'normal',
    }),
    lockedDeviceId: COLOUR_SEED_DEVICE['x-device-id'],
    ...(options.saveId === undefined ? {} : { saveId: options.saveId }),
  });
}

export async function openColourBoard(
  page: Page,
  playerId: string,
  rows: readonly string[],
  options: SeedColourBoardOptions = {},
): Promise<{ readonly saveId: string; readonly path: string }> {
  const saveId = seedColourBoard(playerId, rows, options);
  const path = `/games/colour-game/slots/${String(options.slotNumber ?? 1)}/saves/${saveId}`;
  await page.goto(path);
  await expect(page.locator('.board')).toBeVisible();
  await expect(page.locator('.board')).toBeInViewport();
  return { saveId, path };
}

export async function clickColourCell(
  page: Page,
  cells: readonly (ColourId | null)[],
  index: number,
): Promise<void> {
  await page.getByRole('button', { name: colourTileLabel(cells, index), exact: true }).click();
}

export async function activateColourCell(
  page: Page,
  cells: readonly (ColourId | null)[],
  index: number,
): Promise<void> {
  const tile = page.getByRole('button', { name: colourTileLabel(cells, index), exact: true });
  const hasTouch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  if (hasTouch) {
    await tile.tap();
  } else {
    await tile.click();
  }
}

export async function colourBoardLabels(page: Page): Promise<readonly (string | null)[]> {
  return page
    .locator('.board button')
    .evaluateAll((buttons) => buttons.map((button) => button.getAttribute('aria-label')));
}

export async function expectColourBoard(page: Page, rows: readonly string[]): Promise<void> {
  const cells = colourCellsFromRows(rows);
  await expect(page.locator('.board button')).toHaveCount(100);
  expect(await colourBoardLabels(page)).toEqual(colourTileLabels(cells));
}

export async function expectColourStatus(
  page: Page,
  score: number,
  tilesLeft: number,
  difficulty: string,
): Promise<void> {
  const fields = page.locator('.status-bar dd');
  await expect(fields.nth(0)).toHaveText(String(score));
  await expect(fields.nth(1)).toHaveText(String(tilesLeft));
  await expect(fields.nth(2)).toHaveText(difficulty);
}

export function readColourSaveState(saveId: string): unknown {
  return withDatabase((database) => {
    const row = database.prepare('SELECT state_json FROM save_slots WHERE save_id = ?').get(saveId);
    if (row === undefined) {
      return null;
    }
    return JSON.parse((row as { readonly state_json: string }).state_json) as unknown;
  });
}

export function boardWithSingleGroup(size: number, target: ColourId = 'red'): readonly string[] {
  const palette = (['red', 'blue', 'green', 'yellow', 'purple'] as const).filter(
    (colour) => colour !== target,
  );
  const letterFor = (colour: ColourId): string =>
    ({ red: 'R', blue: 'B', green: 'G', yellow: 'Y', purple: 'P' })[colour];
  return Array.from({ length: 10 }, (_, row) =>
    Array.from({ length: 10 }, (_, column) => {
      if (row === 0 && column < size) {
        return letterFor(target);
      }
      const colour = palette[(column + row) % palette.length];
      if (colour === undefined) {
        throw new Error('The palette must not be empty');
      }
      return letterFor(colour);
    }).join(''),
  );
}

export function colourStateWithRows(
  rows: readonly string[],
  score = 0,
  difficulty: DifficultyId = 'normal',
): ColourGameState {
  return colourStateFromRows(rows, { score, difficulty });
}

export function seedColourResult(
  playerId: string,
  score: number,
  category: 'easy' | 'normal' | 'hard',
  tilesLeft: number,
  finishedAt: string,
): void {
  withDatabase((database) => {
    insertResult(database, colourGameResult(playerId, score, category, tilesLeft, finishedAt));
  });
}

export function corruptColourSave(saveId: string): void {
  withDatabase((database) => {
    database
      .prepare('UPDATE save_slots SET state_json = ? WHERE save_id = ?')
      .run('{"unknownField":true}', saveId);
  });
}
