import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { expect, type Page, type TestInfo } from '@playwright/test';
import { openDatabase } from '../../apps/server/src/database/open-database.js';
import type { GameState as BlockGameState } from '@local/block-game';
import { findValidPair } from '../../packages/number-game/src/find-pair.js';
import { cellsFromRows } from '../../packages/number-game/src/test-support.js';
import { cellsFromRows as blockCellsFromRows } from '../../packages/block-game/src/test-support.js';
import {
  FIXED_PLAYED_AT,
  OLD_PLAYED_AT,
  blockGameState,
  insertResult,
  insertSave,
  numberGameResult,
  numberGameState,
} from '../helpers/m2.js';

export const DATA_DIR = join(process.cwd(), '.playwright-data');
export const SEED_DEVICE = { 'x-device-id': 'seed-device-aaaa' };
export const OTHER_DEVICE = { 'x-device-id': 'other-device-bbbb' };
export const SAVE_ID = '123e4567-e89b-12d3-a456-426614174000';
export const BROKEN_SAVE_ID = '223e4567-e89b-12d3-a456-426614174000';
export const OTHER_SAVE_ID = '323e4567-e89b-12d3-a456-426614174000';

export function uniquePlayerId(testInfo: TestInfo, prefix: string): string {
  const project = testInfo.project.name === 'phone' ? 'P' : 'L';
  return `${prefix}${project}${String(Date.now()).slice(-5)}`;
}

/** Clears saves and results between acceptance tests, leaving player IDs alone. */
export function resetGameData(): void {
  withDatabase((database) => {
    database.exec('DELETE FROM high_scores');
    database.exec('DELETE FROM save_slots');
  });
}

export function withDatabase<T>(work: (database: DatabaseSync) => T): T {
  const database = openDatabase(DATA_DIR);
  // The running acceptance server also writes this file, so wait for its short write locks.
  database.exec('PRAGMA busy_timeout = 5000');
  try {
    return work(database);
  } finally {
    database.close();
  }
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

export interface StartedSave {
  readonly saveId: string;
  readonly slotNumber: number;
  readonly playerId: string;
  readonly state: { readonly cells?: readonly (number | null)[] };
}

export async function startNumberGame(
  page: Page,
  playerId: string,
  slotNumber: number,
  difficulty: 'easy' | 'normal' | 'hard' = 'normal',
  device = SEED_DEVICE,
): Promise<StartedSave> {
  const response = await page.request.post(`/api/games/number-game/slots/${String(slotNumber)}`, {
    headers: device,
    data: { playerId, options: { difficulty } },
  });
  if (response.status() !== 201) {
    throw new Error(`Could not start Number Game: ${await response.text()}`);
  }
  return (await response.json()) as StartedSave;
}

export async function startBlockGame(
  page: Page,
  playerId: string,
  slotNumber: number,
  device = SEED_DEVICE,
): Promise<StartedSave> {
  const response = await page.request.post(`/api/games/block-game/slots/${String(slotNumber)}`, {
    headers: device,
    data: { playerId, options: {} },
  });
  if (response.status() !== 201) {
    throw new Error(`Could not start Block Game: ${await response.text()}`);
  }
  return (await response.json()) as StartedSave;
}

export async function openPlayPage(
  page: Page,
  gameId: string,
  slotNumber: number,
  saveId: string,
): Promise<void> {
  await page.goto(`/games/${gameId}/slots/${String(slotNumber)}/saves/${saveId}`);
}

export function pairOf(state: { readonly cells?: readonly (number | null)[] }): {
  readonly firstIndex: number;
  readonly secondIndex: number;
} {
  const pair = findValidPair((state.cells ?? []) as never, 10);
  if (pair === null) {
    throw new Error('The test state has no pair to click');
  }
  return pair;
}

export function cellLabel(index: number): string {
  return `Row ${String(Math.floor(index / 10) + 1)}, column ${String((index % 10) + 1)}: `;
}

export async function clickPair(
  page: Page,
  state: { readonly cells?: readonly (number | null)[] },
  pair: { readonly firstIndex: number; readonly secondIndex: number },
): Promise<void> {
  const nameOf = (index: number): string =>
    `${cellLabel(index)}${String(state.cells?.[index] ?? '')}`;
  await page.getByRole('button', { name: nameOf(pair.firstIndex), exact: true }).click();
  await page.getByRole('button', { name: nameOf(pair.secondIndex), exact: true }).click();
}

export function seedNumberSave(
  slotNumber: number,
  playerId: string,
  options: {
    readonly score?: number;
    readonly stage?: number;
    readonly difficulty?: 'easy' | 'normal' | 'hard';
    readonly addNumbersLeft?: number;
    readonly rows?: readonly string[];
    readonly savedId?: string;
    readonly lastPlayedAt?: string;
    readonly lockedDeviceId?: string;
    readonly stateVersion?: number;
  } = {},
): string {
  return withDatabase((database) =>
    insertSave(database, {
      gameId: 'number-game',
      slotNumber,
      playerId,
      saveId: options.savedId ?? SAVE_ID,
      lastPlayedAt: options.lastPlayedAt ?? OLD_PLAYED_AT,
      lockedDeviceId: options.lockedDeviceId ?? SEED_DEVICE['x-device-id'],
      ...(options.stateVersion === undefined ? {} : { stateVersion: options.stateVersion }),
      state: numberGameState({
        score: options.score ?? 0,
        stage: options.stage ?? 1,
        difficulty: options.difficulty ?? 'normal',
        addNumbersLeft: options.addNumbersLeft ?? 5,
        ...(options.rows === undefined ? {} : { cells: cellsFromRows(options.rows) }),
      }),
    }),
  );
}

export function seedBlockSave(
  slotNumber: number,
  playerId: string,
  options: {
    readonly score?: number;
    readonly linesCleared?: number;
    readonly saveId?: string;
    readonly slots?: BlockGameState['slots'];
    readonly rows?: readonly string[];
    readonly shapesPlaced?: number;
    readonly streak?: number;
    readonly randomState?: number;
  } = {},
): string {
  return withDatabase((database) =>
    insertSave(database, {
      gameId: 'block-game',
      slotNumber,
      playerId,
      saveId: options.saveId ?? OTHER_SAVE_ID,
      lastPlayedAt: FIXED_PLAYED_AT,
      state: blockGameState({
        score: options.score ?? 420,
        linesCleared: options.linesCleared ?? 17,
        ...(options.slots === undefined ? {} : { slots: options.slots }),
        ...(options.rows === undefined ? {} : { cells: blockCellsFromRows(options.rows) }),
        ...(options.shapesPlaced === undefined ? {} : { shapesPlaced: options.shapesPlaced }),
        ...(options.streak === undefined ? {} : { streak: options.streak }),
        ...(options.randomState === undefined ? {} : { randomState: options.randomState }),
      }),
    }),
  );
}

/** The aria-label of every numbered board cell, in reading order. */
export async function numberBoardLabels(page: Page): Promise<(string | null)[]> {
  return page
    .locator('.board button.cell')
    .evaluateAll((cells) => cells.map((cell) => cell.getAttribute('aria-label')));
}

/** Asserts that the Number Game board shows exactly the numbers in the given text rows. */
export async function expectNumberBoard(page: Page, rows: readonly string[]): Promise<void> {
  const expected = rows
    .flatMap((row, rowIndex) =>
      Array.from(row, (character, columnIndex) =>
        character === '.'
          ? null
          : `Row ${String(rowIndex + 1)}, column ${String(columnIndex + 1)}: ${character}`,
      ),
    )
    .filter((label): label is string => label !== null);
  await expect(page.locator('.board button.cell')).toHaveCount(expected.length);
  expect(await numberBoardLabels(page)).toEqual(expected);
}

/** Drags the first shape in the hand onto the top-left board cell with real touch events. */
export async function dragFirstShapeToBoard(page: Page): Promise<void> {
  const slot = page.locator('li.slot').first();
  const board = page.locator('[role="img"][aria-label^="Board"]');
  await slot.scrollIntoViewIfNeeded();
  const slotBox = await slot.boundingBox();
  const boardBox = await board.boundingBox();
  if (slotBox === null || boardBox === null) {
    throw new Error('The Block Game slot and board must be on screen');
  }
  const start = { x: slotBox.x + slotBox.width / 2, y: slotBox.y + slotBox.height / 2 };
  // A finger holds a one-cell shape 56 px above the touch, so the drop point is lower.
  const isTouch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  const end = isTouch
    ? { x: boardBox.x + 16, y: boardBox.y + 96 }
    : { x: boardBox.x + 16, y: boardBox.y + 16 };
  if (!isTouch) {
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(end.x, end.y, { steps: 5 });
    await page.mouse.up();
    return;
  }
  const touch = await page.context().newCDPSession(page);
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [start],
  });
  for (let step = 1; step <= 5; step += 1) {
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [
        {
          x: start.x + ((end.x - start.x) * step) / 5,
          y: start.y + ((end.y - start.y) * step) / 5,
        },
      ],
    });
  }
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

export function seedNumberResult(playerId: string, score: number, finishedAt: string): void {
  withDatabase((database) => {
    insertResult(database, numberGameResult(playerId, score, finishedAt));
  });
}

export function seedNumberResultWithCategory(
  playerId: string,
  score: number,
  category: 'easy' | 'normal' | 'hard',
  finishedAt: string,
): void {
  withDatabase((database) => {
    insertResult(database, {
      gameId: 'number-game',
      playerId,
      score,
      category,
      details: { stage: 6, difficulty: category },
      finishedAt,
    });
  });
}

export function seedBlockResult(
  playerId: string,
  score: number,
  linesCleared: number,
  finishedAt: string,
): void {
  withDatabase((database) => {
    insertResult(database, {
      gameId: 'block-game',
      playerId,
      score,
      category: 'standard',
      details: { linesCleared },
      finishedAt,
    });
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

export function seedUnreadableNumberResult(
  playerId: string,
  score: number,
  finishedAt: string,
): void {
  withDatabase((database) => {
    database
      .prepare(
        `INSERT INTO high_scores
           (game_id, score, category, details_json, details_version, finished_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(
        'number-game',
        score,
        'normal',
        JSON.stringify({ stage: 'six', difficulty: 'normal' }),
        2,
        finishedAt,
      );
    const inserted = database
      .prepare('SELECT high_score_id FROM high_scores ORDER BY high_score_id DESC LIMIT 1')
      .get();
    const highScoreId = (inserted as { high_score_id: number }).high_score_id;
    database
      .prepare(
        'INSERT INTO high_score_players (high_score_id, player_id, position) VALUES (?, ?, 0)',
      )
      .run(highScoreId, playerId);
  });
}

export function corruptNumberSave(saveId: string): void {
  withDatabase((database) => {
    database
      .prepare('UPDATE save_slots SET state_json = ? WHERE save_id = ?')
      .run('{"unknownField":true}', saveId);
  });
}
