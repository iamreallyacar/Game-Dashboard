import { expect, type Page } from '@playwright/test';
import { isDigit, type Cell, type Digit } from '../../packages/number-game/src/cell.js';
import { findAllValidPairs, findValidPair } from '../../packages/number-game/src/find-pair.js';
import { cellsFromRows } from '../../packages/number-game/src/test-support.js';
import {
  OLD_PLAYED_AT,
  insertResult,
  insertSave,
  numberGameResult,
  numberGameState,
} from '../helpers/game-fixtures.js';
import { SAVE_ID, SEED_DEVICE, type StartedSave, withDatabase } from './dashboard-helpers.js';

export interface BoardState {
  readonly cells: readonly Cell[];
  readonly rows: number;
}

const CELL_LABEL = /^Row (\d+), column (\d+): (\d)$/;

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

export function cellName(index: number, digit: number): string {
  return `Row ${String(Math.floor(index / 10) + 1)}, column ${String((index % 10) + 1)}: ${String(digit)}`;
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
    readonly reshuffleLeft?: number;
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
        ...(options.reshuffleLeft === undefined ? {} : { reshuffleLeft: options.reshuffleLeft }),
        ...(options.rows === undefined ? {} : { cells: cellsFromRows(options.rows) }),
      }),
    }),
  );
}

export async function numberBoardLabels(page: Page): Promise<(string | null)[]> {
  return page
    .locator('.board button.cell')
    .evaluateAll((cells) => cells.map((cell) => cell.getAttribute('aria-label')));
}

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

export async function readNumberBoard(page: Page): Promise<BoardState> {
  const labels = await page
    .locator('.board button.cell')
    .evaluateAll((buttons) => buttons.map((button) => button.getAttribute('aria-label')));
  let rows = 0;
  const cells: Cell[] = [];
  for (const label of labels) {
    if (label === null) {
      continue;
    }
    const match = CELL_LABEL.exec(label);
    if (match === null) {
      throw new Error(`Unexpected board cell label: ${label}`);
    }
    const row = Number(match[1]);
    const column = Number(match[2]);
    const digit = Number(match[3]);
    if (!isDigit(digit)) {
      throw new Error(`Unexpected board digit: ${String(match[3])}`);
    }
    rows = Math.max(rows, row);
    cells[(row - 1) * 10 + (column - 1)] = digit;
  }
  const fullCells = Array.from({ length: rows * 10 }, (_, index) => cells[index] ?? null);
  return { cells: fullCells, rows };
}

export async function clickBoardCells(
  page: Page,
  cells: readonly Cell[],
  indexes: readonly number[],
): Promise<void> {
  for (const index of indexes) {
    const digit = cells[index];
    if (digit === null || digit === undefined) {
      throw new Error(`Cell ${String(index)} is empty and cannot be clicked`);
    }
    await page.getByRole('button', { name: cellName(index, digit), exact: true }).click();
  }
}

export async function clickBoardIndexes(page: Page, indexes: readonly number[]): Promise<void> {
  const board = await readNumberBoard(page);
  await clickBoardCells(page, board.cells, indexes);
}

export async function clickFirstVisiblePair(page: Page): Promise<void> {
  const board = await readNumberBoard(page);
  const pair = findValidPair(board.cells, 10);
  if (pair === null) {
    throw new Error('The board has no visible pair');
  }
  await clickBoardCells(page, board.cells, [pair.firstIndex, pair.secondIndex]);
}

export async function boardHasVisiblePair(page: Page): Promise<boolean> {
  const board = await readNumberBoard(page);
  return findValidPair(board.cells, 10) !== null;
}

export async function visiblePairCount(page: Page): Promise<number> {
  const board = await readNumberBoard(page);
  return findAllValidPairs(board.cells, 10).length;
}

export async function boardDigits(page: Page): Promise<readonly Digit[]> {
  const board = await readNumberBoard(page);
  return board.cells.filter((cell): cell is Digit => cell !== null);
}

export async function statusValues(page: Page): Promise<readonly string[]> {
  return page.locator('.status-bar dd').allTextContents();
}

export async function openSeededNumberGame(
  page: Page,
  rows: readonly string[],
  options: {
    readonly slotNumber?: number;
    readonly playerId: string;
    readonly score?: number;
    readonly stage?: number;
    readonly difficulty?: 'easy' | 'normal' | 'hard';
    readonly addNumbersLeft?: number;
    readonly reshuffleLeft?: number;
    readonly saveId?: string;
    readonly stateVersion?: number;
  },
): Promise<void> {
  const slotNumber = options.slotNumber ?? 1;
  const saveId = seedNumberSave(slotNumber, options.playerId, {
    rows,
    ...(options.score === undefined ? {} : { score: options.score }),
    ...(options.stage === undefined ? {} : { stage: options.stage }),
    ...(options.difficulty === undefined ? {} : { difficulty: options.difficulty }),
    ...(options.addNumbersLeft === undefined ? {} : { addNumbersLeft: options.addNumbersLeft }),
    ...(options.reshuffleLeft === undefined ? {} : { reshuffleLeft: options.reshuffleLeft }),
    ...(options.saveId === undefined ? {} : { savedId: options.saveId }),
    ...(options.stateVersion === undefined ? {} : { stateVersion: options.stateVersion }),
  });
  await page.goto(`/games/number-game/slots/${String(slotNumber)}/saves/${saveId}`);
  await expect(page.locator('.board')).toBeVisible();
}

export async function startAndOpenNumberGame(
  page: Page,
  playerId: string,
  slotNumber: number,
  difficulty: 'easy' | 'normal' | 'hard',
): Promise<void> {
  const started = await startNumberGame(page, playerId, slotNumber, difficulty);
  await page.goto(`/games/number-game/slots/${String(slotNumber)}/saves/${started.saveId}`);
  await expect(page.locator('.board')).toBeVisible();
}

export async function expectBoardAndScores(
  page: Page,
  rows: readonly string[],
  score: string,
): Promise<void> {
  await expectNumberBoard(page, rows);
  await expect(page.locator('.status-bar dd').first()).toHaveText(score);
}
