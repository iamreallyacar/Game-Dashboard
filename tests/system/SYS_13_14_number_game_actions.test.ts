import { DIFFICULTY_PRESETS, type DifficultyId, type GameState } from '@local/number-game';
import { countNumbers } from '../../packages/number-game/src/board.js';
import { findAllValidPairs, findValidPair } from '../../packages/number-game/src/find-pair.js';
import { pairGroupsWithOddCount } from '../../packages/number-game/src/pair.js';
import { cellsFromRows } from '../../packages/number-game/src/test-support.js';
import { describe, expect, it } from 'vitest';
import { startInMemoryServer, type InMemoryServer } from '../helpers/server.js';
import { DEVICE_A, NUMBER_SAVE_ID, insertSave, numberGameState } from '../helpers/m2.js';

async function createPlayer(server: InMemoryServer): Promise<void> {
  const response = await server.app.inject({
    method: 'POST',
    url: '/api/players',
    body: { playerId: 'Sam' },
  });
  expect([201, 409]).toContain(response.statusCode);
}

async function startGame(
  server: InMemoryServer,
  difficulty: DifficultyId,
  slotNumber = 1,
): Promise<{ readonly saveId: string; readonly state: GameState }> {
  await createPlayer(server);
  const started = await server.app.inject({
    method: 'POST',
    url: `/api/games/number-game/slots/${String(slotNumber)}`,
    headers: DEVICE_A,
    body: { playerId: 'Sam', options: { difficulty } },
  });
  expect(started.statusCode).toBe(201);
  return started.json();
}

async function seedSave(
  server: InMemoryServer,
  rows: readonly string[],
  overrides: Partial<GameState> = {},
  saveId = NUMBER_SAVE_ID,
  slotNumber = 1,
): Promise<string> {
  await createPlayer(server);
  insertSave(server.database, {
    gameId: 'number-game',
    slotNumber,
    playerId: 'Sam',
    state: numberGameState({ cells: cellsFromRows(rows), ...overrides }),
    saveId,
  });
  return saveId;
}

async function openState(
  server: InMemoryServer,
  saveId: string,
  slotNumber = 1,
): Promise<{ readonly state: GameState; readonly moveCount: number }> {
  const opened = await server.app.inject({
    method: 'POST',
    url: `/api/games/number-game/slots/${String(slotNumber)}/saves/${saveId}/open`,
    headers: DEVICE_A,
  });
  expect(opened.statusCode).toBe(200);
  return opened.json();
}

async function postMove(server: InMemoryServer, saveId: string, move: unknown, slotNumber = 1) {
  return server.app.inject({
    method: 'POST',
    url: `/api/games/number-game/slots/${String(slotNumber)}/saves/${saveId}/moves`,
    headers: DEVICE_A,
    body: { move, moveNumber: 0 },
  });
}

describe('SYS-13 Add Numbers at the end of the board', () => {
  it('SYS_13_adds_ten_numbers_after_the_last_number_fills_new_rows_and_spends_one_use', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      const rows = ['1234567891', '2345678912'];
      const before = cellsFromRows(rows);
      const saveId = await seedSave(server, rows, { addNumbersLeft: 5 });
      const moved = await postMove(server, saveId, { type: 'add-numbers' });
      expect(moved.statusCode).toBe(200);
      const opened = await openState(server, saveId);
      expect(opened.state.addNumbersLeft).toBe(4);
      expect(opened.state.cells).toHaveLength(30);
      expect(countNumbers(opened.state.cells)).toBe(30);
      expect(opened.state.cells.slice(0, 20)).toEqual(before);
      const added = opened.state.cells.slice(20);
      const digitsBefore = new Set(before);
      expect(added.every((digit) => digit !== null && digitsBefore.has(digit))).toBe(true);
      expect(pairGroupsWithOddCount(opened.state.cells)).toEqual([]);
    } finally {
      await server.close();
    }
  });

  it('SYS_13_adds_one_more_digit_when_a_pair_group_needs_it', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      const rows = ['1122334455', '667788991.'];
      const before = cellsFromRows(rows);
      expect(countNumbers(before)).toBe(19);
      expect(pairGroupsWithOddCount(before)).toHaveLength(1);
      const saveId = await seedSave(server, rows, { addNumbersLeft: 5 });
      const moved = await postMove(server, saveId, { type: 'add-numbers' });
      expect(moved.statusCode).toBe(200);
      const opened = await openState(server, saveId);
      expect(opened.state.cells).toHaveLength(30);
      expect(countNumbers(opened.state.cells)).toBe(30);
      expect(pairGroupsWithOddCount(opened.state.cells)).toEqual([]);
      expect(opened.state.addNumbersLeft).toBe(4);
    } finally {
      await server.close();
    }
  });

  it('SYS_13_refuses_with_no_uses_left_and_leaves_the_board_unchanged', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      const saveId = await seedSave(server, ['1234567891', '2345678912'], {
        addNumbersLeft: 0,
      });
      const moved = await postMove(server, saveId, { type: 'add-numbers' });
      expect(moved.statusCode).toBe(422);
      expect(moved.json()).toMatchObject({ error: 'move-refused', reason: 'no-uses-left' });
      const opened = await openState(server, saveId);
      expect(opened.moveCount).toBe(0);
      expect(opened.state.cells).toEqual(cellsFromRows(['1234567891', '2345678912']));
    } finally {
      await server.close();
    }
  });

  it('SYS_13_uses_only_digits_still_on_the_board_and_leaves_a_visible_pair_on_a_stuck_board', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      const saveId = await seedSave(server, ['3737373737', '37373737..']);
      const moved = await postMove(server, saveId, { type: 'add-numbers' });
      expect(moved.statusCode).toBe(200);
      const opened = await openState(server, saveId);
      const added = opened.state.cells.slice(18).filter((digit) => digit !== null);
      expect(added.length).toBeGreaterThan(0);
      expect(added.every((digit) => digit === 3 || digit === 7)).toBe(true);

      const stuckSaveId = await seedSave(
        server,
        ['1212121212', '3434343434'],
        { addNumbersLeft: 1 },
        '223e4567-e89b-12d3-a456-426614174000',
        2,
      );
      expect(findValidPair(cellsFromRows(['1212121212', '3434343434']), 10)).toBeNull();
      const stuckMoved = await postMove(server, stuckSaveId, { type: 'add-numbers' }, 2);
      expect(stuckMoved.statusCode).toBe(200);
      const stuckOpened = await openState(server, stuckSaveId, 2);
      expect(findValidPair(stuckOpened.state.cells, 10)).not.toBeNull();
    } finally {
      await server.close();
    }
  });

  it('SYS_13_adds_numbers_past_the_last_row_and_keeps_them_reachable_below_the_board', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      const rows = Array<string>(10).fill('1234567891');
      const saveId = await seedSave(server, rows);
      const moved = await postMove(server, saveId, { type: 'add-numbers' });
      expect(moved.statusCode).toBe(200);
      const opened = await openState(server, saveId);
      expect(opened.state.cells).toHaveLength(150);
      expect(countNumbers(opened.state.cells)).toBe(150);
    } finally {
      await server.close();
    }
  });
});

describe('SYS-14 Choose a Number Game difficulty and use hints', () => {
  const presetCases: readonly [DifficultyId, number, number | 'unlimited'][] = [
    ['easy', 8, 'unlimited'],
    ['normal', 5, 3],
    ['hard', 3, 0],
  ];

  for (const [difficulty, uses, hints] of presetCases) {
    it(`SYS_14_starts_a_${difficulty}_game_with_its_uses_hints_and_opening_pair_count`, async () => {
      const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
      try {
        const started = await startGame(server, difficulty);
        expect(started.state.addNumbersLeft).toBe(uses);
        expect(started.state.hintsLeft).toBe(hints);
        const openPairs = findAllValidPairs(started.state.cells, 10).length;
        expect(openPairs).toBeGreaterThanOrEqual(
          DIFFICULTY_PRESETS[difficulty].startingOpenPairsRange.min,
        );
        expect(openPairs).toBeLessThanOrEqual(
          DIFFICULTY_PRESETS[difficulty].startingOpenPairsRange.max,
        );
      } finally {
        await server.close();
      }
    });
  }

  it('SYS_14_a_hint_highlights_a_pair_and_spends_one_hint', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      const started = await startGame(server, 'normal');
      const moved = await postMove(server, started.saveId, { type: 'hint' });
      expect(moved.statusCode).toBe(200);
      const opened = await openState(server, started.saveId);
      expect(opened.state.hintsLeft).toBe(2);
      expect(opened.state.score).toBe(0);
      expect(findValidPair(opened.state.cells, 10)).not.toBeNull();
    } finally {
      await server.close();
    }
  });

  it('SYS_14_refuses_a_hint_with_no_hints_left_or_no_pair_without_spending_one', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      const noHintsSave = await seedSave(server, ['55........'], { hintsLeft: 0 });
      const noHints = await postMove(server, noHintsSave, { type: 'hint' });
      expect(noHints.statusCode).toBe(422);
      expect(noHints.json()).toMatchObject({ error: 'move-refused', reason: 'no-hints-left' });
      const noHintsOpened = await openState(server, noHintsSave);
      expect(noHintsOpened.moveCount).toBe(0);
      expect(noHintsOpened.state.hintsLeft).toBe(0);

      const noPairSave = await seedSave(
        server,
        ['1212121212', '3434343434'],
        { hintsLeft: 2 },
        '223e4567-e89b-12d3-a456-426614174000',
        2,
      );
      const noPair = await postMove(server, noPairSave, { type: 'hint' }, 2);
      expect(noPair.statusCode).toBe(422);
      expect(noPair.json()).toMatchObject({ error: 'move-refused', reason: 'no-pair-available' });
      const noPairOpened = await openState(server, noPairSave, 2);
      expect(noPairOpened.moveCount).toBe(0);
      expect(noPairOpened.state.hintsLeft).toBe(2);
    } finally {
      await server.close();
    }
  });
});
