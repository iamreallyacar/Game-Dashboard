import { DIFFICULTY_PRESETS, type DifficultyId, type GameState } from '@local/number-game';
import { describe, expect, it } from 'vitest';
import { countNumbers } from '../../packages/number-game/src/board.js';
import { findFewestNumbersLeft } from '../../packages/number-game/src/clear-search.js';
import { findAllValidPairs, findValidPair } from '../../packages/number-game/src/find-pair.js';
import { pairGroupsWithOddCount } from '../../packages/number-game/src/pair.js';
import { cellsFromRows } from '../../packages/number-game/src/test-support.js';
import {
  DEVICE_A,
  DEVICE_B,
  insertSave,
  NUMBER_SAVE_ID,
  numberGameState,
} from '../helpers/game-fixtures.js';
import { startInMemoryServer, type InMemoryServer } from '../helpers/server.js';

interface OpenedSave {
  readonly state: GameState;
  readonly moveCount: number;
}

async function createPlayer(server: InMemoryServer, playerId = 'Sam'): Promise<void> {
  const response = await server.app.inject({
    method: 'POST',
    url: '/api/players',
    body: { playerId },
  });
  expect([201, 409]).toContain(response.statusCode);
}

async function startNumberGame(
  server: InMemoryServer,
  difficulty: DifficultyId = 'normal',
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
  return started.json<{ readonly saveId: string; readonly state: GameState }>();
}

async function seedNumberSave(
  server: InMemoryServer,
  rows: readonly string[],
  overrides: Partial<GameState> = {},
  saveId = NUMBER_SAVE_ID,
  slotNumber = 1,
  stateVersion?: number,
): Promise<string> {
  await createPlayer(server);
  insertSave(server.database, {
    gameId: 'number-game',
    slotNumber,
    playerId: 'Sam',
    state: numberGameState({ cells: cellsFromRows(rows), ...overrides }),
    saveId,
    ...(stateVersion === undefined ? {} : { stateVersion }),
  });
  return saveId;
}

async function openNumberState(
  server: InMemoryServer,
  saveId: string,
  slotNumber = 1,
  device: Readonly<Record<string, string>> = DEVICE_A,
): Promise<OpenedSave> {
  const opened = await server.app.inject({
    method: 'POST',
    url: `/api/games/number-game/slots/${String(slotNumber)}/saves/${saveId}/open`,
    headers: device,
  });
  expect(opened.statusCode).toBe(200);
  return opened.json<OpenedSave>();
}

async function postNumberMove(
  server: InMemoryServer,
  saveId: string,
  move: unknown,
  moveNumber = 0,
  slotNumber = 1,
  device: Readonly<Record<string, string>> = DEVICE_A,
) {
  return server.app.inject({
    method: 'POST',
    url: `/api/games/number-game/slots/${String(slotNumber)}/saves/${saveId}/moves`,
    headers: device,
    body: { move, moveNumber },
  });
}

function sortedDigits(cells: readonly (number | null)[]): readonly number[] {
  return cells.filter((cell): cell is number => cell !== null).sort();
}

describe('SYS-10 Play the Number Game board and make matches', () => {
  it('SYS_10_starts_a_ten_by_ten_board_clears_a_pair_and_refuses_bad_selections', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      const started = await startNumberGame(server);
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
      const moved = await postNumberMove(server, started.saveId, {
        type: 'match',
        firstIndex: pair.firstIndex,
        secondIndex: pair.secondIndex,
      });
      expect(moved.statusCode).toBe(200);
      expect(moved.json()).toEqual({ gameOver: false });
      const opened = await openNumberState(server, started.saveId);
      expect(opened.moveCount).toBe(1);
      expect(opened.state.score).toBe(10);
      expect(opened.state.cells[pair.firstIndex]).toBeNull();
      expect(opened.state.cells[pair.secondIndex]).toBeNull();

      const sameCell = await postNumberMove(
        server,
        started.saveId,
        { type: 'match', firstIndex: pair.firstIndex, secondIndex: pair.firstIndex },
        1,
      );
      expect(sameCell.statusCode).toBe(422);
      expect(sameCell.json()).toMatchObject({ error: 'move-refused', reason: 'same-cell' });

      const badSave = await seedNumberSave(
        server,
        ['3.6.......'],
        {},
        '223e4567-e89b-12d3-a456-426614174000',
        2,
      );
      const bad = await postNumberMove(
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
        const saveId = await seedNumberSave(server, testCase.rows);
        const moved = await postNumberMove(server, saveId, {
          type: 'match',
          firstIndex: testCase.firstIndex,
          secondIndex: testCase.secondIndex,
        });
        expect(moved.statusCode).toBe(200);
        const opened = await openNumberState(server, saveId);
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
        const saveId = await seedNumberSave(server, testCase.rows);
        const moved = await postNumberMove(server, saveId, {
          type: 'match',
          firstIndex: testCase.firstIndex,
          secondIndex: testCase.secondIndex,
        });
        expect(moved.statusCode).toBe(422);
        expect(moved.json()).toMatchObject({ error: 'move-refused', reason: 'no-line-of-sight' });
        const opened = await openNumberState(server, saveId);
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
      const saveId = await seedNumberSave(server, ['11........', '2.........']);
      const moved = await postNumberMove(server, saveId, {
        type: 'match',
        firstIndex: 0,
        secondIndex: 1,
      });
      expect(moved.statusCode).toBe(200);
      const opened = await openNumberState(server, saveId);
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
      const saveId = await seedNumberSave(server, partlyFilled);
      const moved = await postNumberMove(server, saveId, {
        type: 'match',
        firstIndex: 40,
        secondIndex: 43,
      });
      expect(moved.statusCode).toBe(200);
      const opened = await openNumberState(server, saveId);
      expect(opened.state.score).toBe(10);
      expect(opened.state.cells.slice(20, 30)).toEqual(cellsFromRows(['12.......9']));
    } finally {
      await server.close();
    }

    const secondServer = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      const saveId = await seedNumberSave(secondServer, ['3.........', '7.........', '1.........']);
      const moved = await postNumberMove(secondServer, saveId, {
        type: 'match',
        firstIndex: 0,
        secondIndex: 10,
      });
      expect(moved.statusCode).toBe(200);
      const opened = await openNumberState(secondServer, saveId);
      expect(opened.state.score).toBe(110);
      expect(opened.state.cells).toEqual(cellsFromRows(['1.........']));
    } finally {
      await secondServer.close();
    }
  });
});

describe('SYS-13 Add Numbers at the end of the board', () => {
  it('SYS_13_adds_ten_numbers_after_the_last_number_fills_new_rows_and_spends_one_use', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      const rows = ['1234567891', '2345678912'];
      const before = cellsFromRows(rows);
      const saveId = await seedNumberSave(server, rows, { addNumbersLeft: 5 });
      const moved = await postNumberMove(server, saveId, { type: 'add-numbers' });
      expect(moved.statusCode).toBe(200);
      const opened = await openNumberState(server, saveId);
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
      const saveId = await seedNumberSave(server, rows, { addNumbersLeft: 5 });
      const moved = await postNumberMove(server, saveId, { type: 'add-numbers' });
      expect(moved.statusCode).toBe(200);
      const opened = await openNumberState(server, saveId);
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
      const saveId = await seedNumberSave(server, ['1234567891', '2345678912'], {
        addNumbersLeft: 0,
      });
      const moved = await postNumberMove(server, saveId, { type: 'add-numbers' });
      expect(moved.statusCode).toBe(422);
      expect(moved.json()).toMatchObject({ error: 'move-refused', reason: 'no-uses-left' });
      const opened = await openNumberState(server, saveId);
      expect(opened.moveCount).toBe(0);
      expect(opened.state.cells).toEqual(cellsFromRows(['1234567891', '2345678912']));
    } finally {
      await server.close();
    }
  });

  it('SYS_13_uses_only_digits_still_on_the_board_and_leaves_a_visible_pair_on_a_stuck_board', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      const saveId = await seedNumberSave(server, ['3737373737', '37373737..']);
      const moved = await postNumberMove(server, saveId, { type: 'add-numbers' });
      expect(moved.statusCode).toBe(200);
      const opened = await openNumberState(server, saveId);
      const added = opened.state.cells.slice(18).filter((digit) => digit !== null);
      expect(added.length).toBeGreaterThan(0);
      expect(added.every((digit) => digit === 3 || digit === 7)).toBe(true);

      const stuckSaveId = await seedNumberSave(
        server,
        ['1212121212', '3434343434'],
        { addNumbersLeft: 1 },
        '223e4567-e89b-12d3-a456-426614174000',
        2,
      );
      expect(findValidPair(cellsFromRows(['1212121212', '3434343434']), 10)).toBeNull();
      const stuckMoved = await postNumberMove(server, stuckSaveId, { type: 'add-numbers' }, 0, 2);
      expect(stuckMoved.statusCode).toBe(200);
      const stuckOpened = await openNumberState(server, stuckSaveId, 2);
      expect(findValidPair(stuckOpened.state.cells, 10)).not.toBeNull();
    } finally {
      await server.close();
    }
  });

  it('SYS_13_adds_numbers_past_the_last_row_and_keeps_them_reachable_below_the_board', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      const rows = Array<string>(10).fill('1234567891');
      const saveId = await seedNumberSave(server, rows);
      const moved = await postNumberMove(server, saveId, { type: 'add-numbers' });
      expect(moved.statusCode).toBe(200);
      const opened = await openNumberState(server, saveId);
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
        const started = await startNumberGame(server, difficulty);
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
      const started = await startNumberGame(server, 'normal');
      const moved = await postNumberMove(server, started.saveId, { type: 'hint' });
      expect(moved.statusCode).toBe(200);
      const opened = await openNumberState(server, started.saveId);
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
      const noHintsSave = await seedNumberSave(server, ['55........'], { hintsLeft: 0 });
      const noHints = await postNumberMove(server, noHintsSave, { type: 'hint' });
      expect(noHints.statusCode).toBe(422);
      expect(noHints.json()).toMatchObject({ error: 'move-refused', reason: 'no-hints-left' });
      const noHintsOpened = await openNumberState(server, noHintsSave);
      expect(noHintsOpened.moveCount).toBe(0);
      expect(noHintsOpened.state.hintsLeft).toBe(0);

      const noPairSave = await seedNumberSave(
        server,
        ['1212121212', '3434343434'],
        { hintsLeft: 2 },
        '223e4567-e89b-12d3-a456-426614174000',
        2,
      );
      const noPair = await postNumberMove(server, noPairSave, { type: 'hint' }, 0, 2);
      expect(noPair.statusCode).toBe(422);
      expect(noPair.json()).toMatchObject({ error: 'move-refused', reason: 'no-pair-available' });
      const noPairOpened = await openNumberState(server, noPairSave, 2);
      expect(noPairOpened.moveCount).toBe(0);
      expect(noPairOpened.state.hintsLeft).toBe(2);
    } finally {
      await server.close();
    }
  });
});

describe('SYS-15 Clear Number Game stages and finish a game', () => {
  for (const stage of [1, 4, 7, 12]) {
    it(`SYS_15_clears_stage_${String(stage)}_awards_its_bonus_and_starts_the_next_stage`, async () => {
      const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
      try {
        const saveId = await seedNumberSave(server, ['11........'], { stage, score: 0 });
        const moved = await postNumberMove(server, saveId, {
          type: 'match',
          firstIndex: 0,
          secondIndex: 1,
        });
        expect(moved.statusCode).toBe(200);
        expect(moved.json()).toEqual({ gameOver: false });
        const opened = await openNumberState(server, saveId);
        expect(opened.state.stage).toBe(stage + 1);
        expect(opened.state.score).toBe(60 + 500 * stage);
        expect(opened.state.cells).toHaveLength(100);
        expect(opened.state.addNumbersLeft).toBe(5);
        expect(opened.state.hintsLeft).toBe(3);
        expect(findValidPair(opened.state.cells, 10)).not.toBeNull();
      } finally {
        await server.close();
      }
    });
  }

  it('SYS_9_SYS_15_ends_a_stuck_game_records_one_result_frees_the_slot_and_shows_it_in_the_leaderboard_and_personal_bests', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      const saveId = await seedNumberSave(server, ['11........', '23........'], {
        score: 120,
        stage: 3,
        addNumbersLeft: 0,
      });
      const moved = await postNumberMove(server, saveId, {
        type: 'match',
        firstIndex: 0,
        secondIndex: 1,
      });
      expect(moved.statusCode).toBe(200);
      const body = moved.json<{
        readonly gameOver: boolean;
        readonly result: {
          readonly playerId: string;
          readonly score: number;
          readonly category: string;
          readonly details: { readonly stage: number; readonly difficulty: string };
          readonly finishedAt: string;
        };
      }>();
      expect(body.gameOver).toBe(true);
      expect(body.result).toMatchObject({
        playerId: 'Sam',
        score: 180,
        category: 'normal',
        details: { stage: 3, difficulty: 'normal' },
      });
      expect(typeof body.result.finishedAt).toBe('string');

      const slots = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/slots',
      });
      expect(slots.json<{ slots: { save: unknown }[] }>().slots[0]?.save).toBeNull();

      const highs = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/high-scores',
      });
      expect(highs.json()).toMatchObject({
        highScores: [
          {
            playerId: 'Sam',
            score: 180,
            category: 'normal',
            details: { stage: 3, difficulty: 'normal' },
          },
        ],
      });

      const bests = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/personal-bests/Sam',
      });
      expect(bests.json()).toMatchObject({
        personalBests: [{ playerId: 'Sam', score: 180, category: 'normal' }],
      });
    } finally {
      await server.close();
    }
  });

  it('SYS_15_keeps_an_unfinished_game_in_its_slot_for_a_later_continue', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      const startedBody = await startNumberGame(server, 'normal');
      const pair = findValidPair(startedBody.state.cells, 10);
      if (pair === null) {
        throw new Error('A started game must have a visible pair');
      }
      const moved = await postNumberMove(server, startedBody.saveId, {
        type: 'match',
        firstIndex: pair.firstIndex,
        secondIndex: pair.secondIndex,
      });
      expect(moved.statusCode).toBe(200);
      const opened = await openNumberState(server, startedBody.saveId);
      expect(opened.moveCount).toBe(1);
      expect(opened.state.score).toBe(10);
      const slots = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/slots',
      });
      expect(
        slots.json<{ slots: { save: { saveId: string } | null }[] }>().slots[0]?.save?.saveId,
      ).toBe(startedBody.saveId);
    } finally {
      await server.close();
    }
  });
});

describe('SYS-41 Rearrange the board with Reshuffle', () => {
  it('SYS_41_SYS_5_SYS_29_starts_with_one_use_and_applies_a_reshuffle_move_that_saves_at_once', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      const startedBody = await startNumberGame(server, 'normal');
      expect(startedBody.state.reshuffleLeft).toBe(1);

      const moved = await postNumberMove(server, startedBody.saveId, { type: 'reshuffle' }, 0);
      expect(moved.statusCode).toBe(200);
      expect(moved.json()).toEqual({ gameOver: false });

      const opened = await openNumberState(server, startedBody.saveId);
      expect(opened.moveCount).toBe(1);
      expect(opened.state.reshuffleLeft).toBe(0);
      expect(opened.state.score).toBe(startedBody.state.score);
      expect(opened.state.stage).toBe(startedBody.state.stage);
      expect(sortedDigits(opened.state.cells)).toEqual(sortedDigits(startedBody.state.cells));
    } finally {
      await server.close();
    }
  });

  it('SYS_41_SYS_15_SYS_29_rearranges_a_stuck_board_then_refuses_a_spent_reshuffle_with_no_uses_left', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      await seedNumberSave(
        server,
        ['1212121212', '3434343434'],
        { addNumbersLeft: 0 },
        NUMBER_SAVE_ID,
        1,
        2,
      );

      const first = await postNumberMove(server, NUMBER_SAVE_ID, { type: 'reshuffle' }, 0);
      expect(first.statusCode).toBe(200);
      expect(first.json()).toEqual({ gameOver: false });
      const arranged = await openNumberState(server, NUMBER_SAVE_ID);
      expect(arranged.state.reshuffleLeft).toBe(0);
      expect(findValidPair(arranged.state.cells, 10)).not.toBeNull();

      const refused = await postNumberMove(server, NUMBER_SAVE_ID, { type: 'reshuffle' }, 1);
      expect(refused.statusCode).toBe(422);
      expect(refused.json()).toEqual({
        error: 'move-refused',
        message: 'Move refused: no-uses-left',
        reason: 'no-uses-left',
      });
      const unchanged = await openNumberState(server, NUMBER_SAVE_ID);
      expect(unchanged.moveCount).toBe(1);
      expect(unchanged.state.cells).toEqual(arranged.state.cells);
      expect(unchanged.state.score).toBe(arranged.state.score);
      expect(unchanged.state.reshuffleLeft).toBe(0);
    } finally {
      await server.close();
    }
  });

  it('SYS_4_SYS_8_opens_a_save_written_before_reshuffle_existed_with_one_use_and_keeps_its_facts', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      await seedNumberSave(
        server,
        ['55........'],
        { score: 30, stage: 3, addNumbersLeft: 2, hintsLeft: 1 },
        NUMBER_SAVE_ID,
        1,
        2,
      );

      const opened = await openNumberState(server, NUMBER_SAVE_ID);
      expect(opened.state).toMatchObject({
        cells: cellsFromRows(['55........']),
        score: 30,
        stage: 3,
        difficulty: 'normal',
        addNumbersLeft: 2,
        hintsLeft: 1,
        reshuffleLeft: 1,
      });
    } finally {
      await server.close();
    }
  });

  it('SYS_4_keeps_a_spent_reshuffle_spent_after_reopening_on_another_device', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      await seedNumberSave(
        server,
        ['3737......'],
        { score: 1200, stage: 3, addNumbersLeft: 1, hintsLeft: 2 },
        NUMBER_SAVE_ID,
        1,
        2,
      );

      const spent = await postNumberMove(server, NUMBER_SAVE_ID, { type: 'reshuffle' }, 0);
      expect(spent.statusCode).toBe(200);
      const opened = await openNumberState(server, NUMBER_SAVE_ID, 1, DEVICE_B);
      expect(opened.state).toMatchObject({
        score: 1200,
        stage: 3,
        addNumbersLeft: 1,
        hintsLeft: 2,
        reshuffleLeft: 0,
      });
    } finally {
      await server.close();
    }
  });
});
