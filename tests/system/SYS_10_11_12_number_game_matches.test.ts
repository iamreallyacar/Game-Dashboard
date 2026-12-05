import type { GameState } from '@local/number-game';
import { findValidPair } from '../../packages/number-game/src/find-pair.js';
import { findFewestNumbersLeft } from '../../packages/number-game/src/clear-search.js';
import { cellsFromRows } from '../../packages/number-game/src/test-support.js';
import { describe, expect, it } from 'vitest';
import { startInMemoryServer, type InMemoryServer } from '../helpers/server.js';
import { DEVICE_A, NUMBER_SAVE_ID, insertSave, numberGameState } from '../helpers/m2.js';

async function createPlayer(server: InMemoryServer, playerId = 'Sam'): Promise<void> {
  const response = await server.app.inject({
    method: 'POST',
    url: '/api/players',
    body: { playerId },
  });
  expect([201, 409]).toContain(response.statusCode);
}

async function startGame(
  server: InMemoryServer,
  difficulty: 'easy' | 'normal' | 'hard' = 'normal',
) {
  await createPlayer(server);
  const started = await server.app.inject({
    method: 'POST',
    url: '/api/games/number-game/slots/1',
    headers: DEVICE_A,
    body: { playerId: 'Sam', options: { difficulty } },
  });
  expect(started.statusCode).toBe(201);
  return started.json<{ readonly saveId: string; readonly state: GameState }>();
}

async function openState(server: InMemoryServer, saveId: string, slotNumber = 1) {
  const opened = await server.app.inject({
    method: 'POST',
    url: `/api/games/number-game/slots/${String(slotNumber)}/saves/${saveId}/open`,
    headers: DEVICE_A,
  });
  expect(opened.statusCode).toBe(200);
  return opened.json<{ readonly state: GameState; readonly moveCount: number }>();
}

async function seedSave(
  server: InMemoryServer,
  rows: readonly string[],
  saveId = NUMBER_SAVE_ID,
  slotNumber = 1,
) {
  await createPlayer(server);
  insertSave(server.database, {
    gameId: 'number-game',
    slotNumber,
    playerId: 'Sam',
    state: numberGameState({ cells: cellsFromRows(rows) }),
    saveId,
  });
  return saveId;
}

async function postMove(
  server: InMemoryServer,
  saveId: string,
  move: unknown,
  moveNumber = 0,
  slotNumber = 1,
) {
  return server.app.inject({
    method: 'POST',
    url: `/api/games/number-game/slots/${String(slotNumber)}/saves/${saveId}/moves`,
    headers: DEVICE_A,
    body: { move, moveNumber },
  });
}

describe('SYS-10 Play the Number Game board and make matches', () => {
  it('SYS_10_starts_a_ten_by_ten_board_clears_a_pair_and_refuses_bad_selections', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      const started = await startGame(server);
      expect(started.state.cells).toHaveLength(100);
      expect(started.state.cells.length % 10).toBe(0);
      expect(started.state.stage).toBe(1);
      expect(started.state.score).toBe(0);
      expect(
        started.state.cells.every(
          (cell) => cell === null || (Number.isInteger(cell) && cell >= 1 && cell <= 9),
        ),
      ).toBe(true);
      expect(findFewestNumbersLeft(started.state.cells, 10, 200000)).toBe(0);

      const pair = findValidPair(started.state.cells, 10);
      if (pair === null) {
        throw new Error('A started board must have a visible pair');
      }
      const moved = await postMove(server, started.saveId, {
        type: 'match',
        firstIndex: pair.firstIndex,
        secondIndex: pair.secondIndex,
      });
      expect(moved.statusCode).toBe(200);
      expect(moved.json()).toEqual({ gameOver: false });
      const opened = await openState(server, started.saveId);
      expect(opened.moveCount).toBe(1);
      expect(opened.state.score).toBe(10);
      expect(opened.state.cells[pair.firstIndex]).toBeNull();
      expect(opened.state.cells[pair.secondIndex]).toBeNull();

      const sameCell = await postMove(
        server,
        started.saveId,
        { type: 'match', firstIndex: pair.firstIndex, secondIndex: pair.firstIndex },
        1,
      );
      expect(sameCell.statusCode).toBe(422);
      expect(sameCell.json()).toMatchObject({ error: 'move-refused', reason: 'same-cell' });

      const badSave = await seedSave(
        server,
        ['3.6.......'],
        '223e4567-e89b-12d3-a456-426614174000',
        2,
      );
      const bad = await postMove(
        server,
        badSave,
        { type: 'match', firstIndex: 0, secondIndex: 2 },
        0,
        2,
      );
      expect(bad.statusCode).toBe(422);
      expect(bad.json()).toMatchObject({ error: 'move-refused', reason: 'not-a-pair' });
    } finally {
      await server.close();
    }
  });
});

describe('SYS-11 Match across rows, columns, diagonals, and reading order', () => {
  const acceptedCases = {
    'a row': { rows: ['3...7....1'], firstIndex: 0, secondIndex: 4 },
    'a column': {
      rows: ['.3.......1', '1........1', '2........1', '.7.......1'],
      firstIndex: 1,
      secondIndex: 31,
    },
    'a diagonal': {
      rows: ['4........1', '1........1', '..6......1'],
      firstIndex: 0,
      secondIndex: 22,
    },
    'the reading-order edge': {
      rows: ['1.....3...', '.7.......1'],
      firstIndex: 6,
      secondIndex: 11,
    },
  } as const;

  for (const [name, testCase] of Object.entries(acceptedCases)) {
    it(`SYS_11_clears_a_pair_across_${name.replaceAll(' ', '_')}`, async () => {
      const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
      try {
        const saveId = await seedSave(server, testCase.rows);
        const moved = await postMove(server, saveId, {
          type: 'match',
          firstIndex: testCase.firstIndex,
          secondIndex: testCase.secondIndex,
        });
        expect(moved.statusCode).toBe(200);
        const opened = await openState(server, saveId);
        expect(opened.state.cells[testCase.firstIndex]).toBeNull();
        expect(opened.state.cells[testCase.secondIndex]).toBeNull();
        expect(opened.state.score).toBe(10);
      } finally {
        await server.close();
      }
    });
  }

  const refusedCases = {
    'a blocked diagonal': {
      rows: ['2.........', '.5........', '..8.......'],
      firstIndex: 0,
      secondIndex: 22,
    },
    'a blocked row': { rows: ['456.......'], firstIndex: 0, secondIndex: 2 },
    'a blocked reading-order edge': {
      rows: ['......3.1.', '.7........'],
      firstIndex: 6,
      secondIndex: 11,
    },
    'a diagonal at the board edge': {
      rows: ['.........3', '..1.......', '.7........'],
      firstIndex: 9,
      secondIndex: 21,
    },
  } as const;

  for (const [name, testCase] of Object.entries(refusedCases)) {
    it(`SYS_11_refuses_${name.replaceAll(' ', '_')}`, async () => {
      const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
      try {
        const saveId = await seedSave(server, testCase.rows);
        const moved = await postMove(server, saveId, {
          type: 'match',
          firstIndex: testCase.firstIndex,
          secondIndex: testCase.secondIndex,
        });
        expect(moved.statusCode).toBe(422);
        expect(moved.json()).toMatchObject({ error: 'move-refused', reason: 'no-line-of-sight' });
        const opened = await openState(server, saveId);
        expect(opened.moveCount).toBe(0);
        expect(opened.state.cells).toEqual(cellsFromRows(testCase.rows));
      } finally {
        await server.close();
      }
    });
  }
});

describe('SYS-12 Remove empty rows and score Number Game moves', () => {
  it('SYS_12_removes_a_fully_empty_row_and_moves_the_rows_below_up', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      const saveId = await seedSave(server, ['11........', '2.........']);
      const moved = await postMove(server, saveId, {
        type: 'match',
        firstIndex: 0,
        secondIndex: 1,
      });
      expect(moved.statusCode).toBe(200);
      const opened = await openState(server, saveId);
      expect(opened.state.score).toBe(60);
      expect(opened.state.cells).toEqual(cellsFromRows(['2.........']));
    } finally {
      await server.close();
    }
  });

  it('SYS_12_keeps_a_partly_filled_row_in_place_and_awards_points_for_each_removed_row', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      const partlyFilled = ['1.........', '2.........', '12.......9', '1.........', '3..7....1.'];
      const saveId = await seedSave(server, partlyFilled);
      const moved = await postMove(server, saveId, {
        type: 'match',
        firstIndex: 40,
        secondIndex: 43,
      });
      expect(moved.statusCode).toBe(200);
      const opened = await openState(server, saveId);
      expect(opened.state.score).toBe(10);
      expect(opened.state.cells.slice(20, 30)).toEqual(cellsFromRows(['12.......9']));
    } finally {
      await server.close();
    }

    const secondServer = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      const saveId = await seedSave(secondServer, ['3.........', '7.........', '1.........']);
      const moved = await postMove(secondServer, saveId, {
        type: 'match',
        firstIndex: 0,
        secondIndex: 10,
      });
      expect(moved.statusCode).toBe(200);
      const opened = await openState(secondServer, saveId);
      expect(opened.state.score).toBe(110);
      expect(opened.state.cells).toEqual(cellsFromRows(['1.........']));
    } finally {
      await secondServer.close();
    }
  });
});
