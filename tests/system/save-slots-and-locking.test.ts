import { applyAddNumbers, applyHint, applyMatch } from '@local/number-game';
import { describe, expect, it } from 'vitest';
import { HighScoresStore } from '../../apps/server/src/database/high-scores-store.js';
import { SaveSlotsStore } from '../../apps/server/src/database/save-slots-store.js';
import { cellsFromRows } from '../../packages/number-game/src/test-support.js';
import {
  DEVICE_A,
  DEVICE_B,
  FIXED_PLAYED_AT,
  insertSave,
  NUMBER_SAVE_ID,
  numberGameState,
  OLD_PLAYED_AT,
} from '../helpers/game-fixtures.js';
import { startInMemoryServer } from '../helpers/server.js';

const MATCH = { type: 'match', firstIndex: 0, secondIndex: 1 } as const;
const STAGE_FOUR = numberGameState({ score: 1250, stage: 4, addNumbersLeft: 3 });

async function startServerWithPlayers(saveSlotsPerGame = 10) {
  const server = await startInMemoryServer({ saveSlotsPerGame });
  for (const playerId of ['Sam', 'Alex']) {
    const created = await server.app.inject({
      method: 'POST',
      url: '/api/players',
      body: { playerId },
    });
    expect(created.statusCode).toBe(201);
  }
  return server;
}

async function startServerWithSave() {
  const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
  const created = await server.app.inject({
    method: 'POST',
    url: '/api/players',
    body: { playerId: 'Sam' },
  });
  expect(created.statusCode).toBe(201);
  const beforeState = numberGameState();
  const saveId = insertSave(server.database, {
    gameId: 'number-game',
    slotNumber: 1,
    playerId: 'Sam',
    state: beforeState,
    saveId: NUMBER_SAVE_ID,
  });
  return {
    ...server,
    beforeState,
    movesUrl: `/api/games/number-game/slots/1/saves/${saveId}/moves`,
    openUrl: `/api/games/number-game/slots/1/saves/${saveId}/open`,
  };
}

function saveUrl(slotNumber: number, saveId: string): string {
  return `/api/games/number-game/slots/${String(slotNumber)}/saves/${saveId}`;
}

describe('SYS-3 Game page, save slots, and starting a game', () => {
  it('SYS_3_lists_used_and_empty_slots_and_starts_both_games_in_an_empty_slot', async () => {
    const server = await startServerWithPlayers(10);
    try {
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state: STAGE_FOUR,
        saveId: NUMBER_SAVE_ID,
        lastPlayedAt: FIXED_PLAYED_AT,
      });
      const listed = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/slots',
      });
      const slots = listed.json<{ slots: { slotNumber: number; save: unknown }[] }>().slots;
      expect(slots).toHaveLength(10);
      expect(slots[0]?.save).toMatchObject({
        playerId: 'Sam',
        summary: {
          score: 1250,
          category: 'normal',
          details: { stage: 4, difficulty: 'normal' },
        },
      });
      expect(slots[1]).toEqual({ slotNumber: 2, save: null });

      const startedNumber = await server.app.inject({
        method: 'POST',
        url: '/api/games/number-game/slots/2',
        headers: DEVICE_A,
        body: { playerId: 'Sam', options: { difficulty: 'easy' } },
      });
      expect(startedNumber.statusCode).toBe(201);
      expect(startedNumber.json()).toMatchObject({
        slotNumber: 2,
        playerId: 'Sam',
        moveCount: 0,
        state: { difficulty: 'easy', stage: 1, score: 0 },
      });

      const startedBlock = await server.app.inject({
        method: 'POST',
        url: '/api/games/block-game/slots/3',
        headers: DEVICE_A,
        body: { playerId: 'Sam', options: {} },
      });
      expect(startedBlock.statusCode).toBe(201);
      expect(startedBlock.json()).toMatchObject({ slotNumber: 3, playerId: 'Sam', moveCount: 0 });

      const startedAlex = await server.app.inject({
        method: 'POST',
        url: '/api/games/number-game/slots/4',
        headers: DEVICE_A,
        body: { playerId: 'Alex', options: { difficulty: 'hard' } },
      });
      expect(startedAlex.statusCode).toBe(201);
      expect(startedAlex.json()).toMatchObject({ playerId: 'Alex' });
    } finally {
      await server.close();
    }
  });

  it('SYS_3_refuses_to_start_in_a_slot_another_request_filled', async () => {
    const server = await startServerWithPlayers(3);
    try {
      await server.app.inject({
        method: 'POST',
        url: '/api/games/number-game/slots/1',
        headers: DEVICE_A,
        body: { playerId: 'Sam', options: { difficulty: 'easy' } },
      });
      const second = await server.app.inject({
        method: 'POST',
        url: '/api/games/number-game/slots/1',
        headers: DEVICE_B,
        body: { playerId: 'Alex', options: { difficulty: 'hard' } },
      });
      expect(second.statusCode).toBe(409);
      expect(second.json()).toMatchObject({ error: 'slot-in-use' });
      const listed = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/slots',
      });
      expect(
        listed.json<{ slots: { save: { playerId: string } | null }[] }>().slots[0]?.save,
      ).toMatchObject({ playerId: 'Sam' });
    } finally {
      await server.close();
    }
  });
});

describe('SYS-4 Continue a saved game on any device', () => {
  it('SYS_4_opens_the_same_board_score_and_uses_on_another_device_without_changing_the_player', async () => {
    const server = await startServerWithPlayers(3);
    try {
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state: STAGE_FOUR,
        saveId: NUMBER_SAVE_ID,
        lastPlayedAt: OLD_PLAYED_AT,
        lockedDeviceId: DEVICE_A['x-device-id'],
      });
      const opened = await server.app.inject({
        method: 'POST',
        url: `${saveUrl(1, NUMBER_SAVE_ID)}/open`,
        headers: DEVICE_B,
      });
      expect(opened.statusCode).toBe(200);
      expect(opened.json()).toMatchObject({
        playerId: 'Sam',
        lastPlayedAt: OLD_PLAYED_AT,
        moveCount: 0,
        state: { score: 1250, stage: 4, addNumbersLeft: 3, difficulty: 'normal' },
      });
      expect(opened.json<{ state: unknown }>().state).toEqual(STAGE_FOUR);
      expect(new SaveSlotsStore(server.database).findSave('number-game', 1)?.lockedDeviceId).toBe(
        DEVICE_B['x-device-id'],
      );
    } finally {
      await server.close();
    }
  });

  it('SYS_4_refuses_a_play_link_whose_save_no_longer_matches_the_slot', async () => {
    const server = await startServerWithPlayers(3);
    try {
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state: STAGE_FOUR,
        saveId: NUMBER_SAVE_ID,
      });
      const stale = await server.app.inject({
        method: 'POST',
        url: `${saveUrl(1, '123e4567-e89b-12d3-a456-426614174099')}/open`,
        headers: DEVICE_B,
      });
      expect(stale.statusCode).toBe(410);
      expect(stale.json()).toMatchObject({ error: 'save-gone' });
    } finally {
      await server.close();
    }
  });
});

describe('SYS-28 Slot and save routes', () => {
  it('SYS_28_lists_a_broken_save_and_deletes_only_it', async () => {
    const server = await startServerWithPlayers(3);
    try {
      const brokenSaveId = insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 2,
        playerId: 'Sam',
        state: numberGameState(),
        saveId: '123e4567-e89b-12d3-a456-426614174002',
      });
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Alex',
        state: numberGameState({ score: 30 }),
        saveId: '123e4567-e89b-12d3-a456-426614174001',
      });
      server.database
        .prepare('UPDATE save_slots SET state_json = ? WHERE save_id = ?')
        .run('{"broken":true}', brokenSaveId);

      const listed = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/slots',
      });
      const slots = listed.json<{ slots: { save: unknown }[] }>().slots;
      expect(slots[0]?.save).toMatchObject({ playerId: 'Alex', summary: { score: 30 } });
      expect(slots[1]?.save).toEqual({
        saveId: brokenSaveId,
        playerId: 'Sam',
        lastPlayedAt: OLD_PLAYED_AT,
        broken: true,
      });

      await server.app.inject({ method: 'DELETE', url: saveUrl(2, brokenSaveId) });
      const after = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/slots',
      });
      expect(after.json<{ slots: unknown[] }>().slots).toMatchObject([
        { slotNumber: 1, save: { playerId: 'Alex' } },
        { slotNumber: 2, save: null },
        { slotNumber: 3, save: null },
      ]);
    } finally {
      await server.close();
    }
  });

  it('SYS_28_opens_only_the_lock_requires_device_headers_and_refuses_an_oversized_slot', async () => {
    const server = await startServerWithPlayers(3);
    try {
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state: STAGE_FOUR,
        saveId: NUMBER_SAVE_ID,
        lockedDeviceId: DEVICE_A['x-device-id'],
        lastPlayedAt: OLD_PLAYED_AT,
      });
      const opened = await server.app.inject({
        method: 'POST',
        url: `${saveUrl(1, NUMBER_SAVE_ID)}/open`,
        headers: DEVICE_B,
      });
      expect(opened.json()).toMatchObject({ lastPlayedAt: OLD_PLAYED_AT, moveCount: 0 });
      expect(new SaveSlotsStore(server.database).findSave('number-game', 1)).toMatchObject({
        lockedDeviceId: DEVICE_B['x-device-id'],
        lastPlayedAt: OLD_PLAYED_AT,
      });

      for (const request of [
        {
          method: 'POST',
          url: '/api/games/number-game/slots/1',
          body: { playerId: 'Sam', options: { difficulty: 'easy' } },
        },
        { method: 'POST', url: `${saveUrl(1, NUMBER_SAVE_ID)}/open` },
      ] as const) {
        const response = await server.app.inject(request);
        expect(response.statusCode).toBe(400);
        expect(response.json()).toMatchObject({ error: 'invalid-request' });
      }

      const above = await server.app.inject({
        method: 'POST',
        url: '/api/games/number-game/slots/4',
        headers: DEVICE_A,
        body: { playerId: 'Sam', options: { difficulty: 'easy' } },
      });
      expect(above.statusCode).toBe(404);
      expect(above.json()).toMatchObject({ error: 'unknown-slot' });

      const deleted = await server.app.inject({
        method: 'DELETE',
        url: saveUrl(1, NUMBER_SAVE_ID),
      });
      expect(deleted.statusCode).toBe(204);
    } finally {
      await server.close();
    }
  });
});

describe('SYS-5 Save automatically and report failures', () => {
  it('SYS_5_saves_every_accepted_move_without_a_separate_save_action', async () => {
    const server = await startServerWithSave();
    try {
      const moved = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
        body: { move: MATCH, moveNumber: 0 },
      });
      expect(moved.statusCode).toBe(200);
      const opened = await server.app.inject({
        method: 'POST',
        url: server.openUrl,
        headers: DEVICE_A,
      });
      const expected = applyMatch(server.beforeState, MATCH.firstIndex, MATCH.secondIndex);
      if (!expected.accepted) {
        throw new Error('The SYS-5 match must be accepted by the Number Game rules');
      }
      const openedBody = opened.json<{ moveCount: number; state: unknown }>();
      expect(openedBody.moveCount).toBe(1);
      expect(openedBody.state).toEqual(expected.state);
      expect(openedBody.state).toMatchObject({ score: expected.state.score });
    } finally {
      await server.close();
    }
  });

  it('SYS_5_saves_add_numbers_and_a_stage_clear_without_a_separate_save_action', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      await server.app.inject({
        method: 'POST',
        url: '/api/players',
        body: { playerId: 'Sam' },
      });
      const addNumbersState = numberGameState({
        cells: cellsFromRows(['1234567891', '2345678912']),
        addNumbersLeft: 5,
      });
      const addNumbersSaveId = insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state: addNumbersState,
        saveId: NUMBER_SAVE_ID,
      });
      const addNumbersMove = await server.app.inject({
        method: 'POST',
        url: `/api/games/number-game/slots/1/saves/${addNumbersSaveId}/moves`,
        headers: DEVICE_A,
        body: { move: { type: 'add-numbers' }, moveNumber: 0 },
      });
      expect(addNumbersMove.statusCode).toBe(200);
      const expectedAddNumbers = applyAddNumbers(addNumbersState);
      if (!expectedAddNumbers.accepted) {
        throw new Error('The SYS-5 Add Numbers move must be accepted by the rules');
      }
      const openedAddNumbers = await server.app.inject({
        method: 'POST',
        url: `/api/games/number-game/slots/1/saves/${addNumbersSaveId}/open`,
        headers: DEVICE_A,
      });
      expect(openedAddNumbers.json()).toMatchObject({ moveCount: 1 });
      expect(openedAddNumbers.json<{ state: unknown }>().state).toEqual(expectedAddNumbers.state);

      const stageClearState = numberGameState({ cells: cellsFromRows(['11........']) });
      const stageSaveId = insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 2,
        playerId: 'Sam',
        state: stageClearState,
        saveId: '223e4567-e89b-12d3-a456-426614174000',
      });
      const stageMove = await server.app.inject({
        method: 'POST',
        url: `/api/games/number-game/slots/2/saves/${stageSaveId}/moves`,
        headers: DEVICE_A,
        body: { move: MATCH, moveNumber: 0 },
      });
      expect(stageMove.statusCode).toBe(200);
      const expectedStage = applyMatch(stageClearState, MATCH.firstIndex, MATCH.secondIndex);
      if (!expectedStage.accepted) {
        throw new Error('The SYS-5 stage clear must be accepted by the rules');
      }
      const openedStage = await server.app.inject({
        method: 'POST',
        url: `/api/games/number-game/slots/2/saves/${stageSaveId}/open`,
        headers: DEVICE_A,
      });
      expect(openedStage.json()).toMatchObject({ moveCount: 1 });
      expect(openedStage.json<{ state: unknown }>().state).toEqual(expectedStage.state);
      expect(expectedStage.state.stage).toBe(2);
    } finally {
      await server.close();
    }
  });
});

describe('SYS-6 Hand a save to the device that opened it', () => {
  it('SYS_6_only_the_device_that_opened_the_save_may_move_it', async () => {
    const server = await startServerWithSave();
    try {
      const openedByLaptop = await server.app.inject({
        method: 'POST',
        url: server.openUrl,
        headers: DEVICE_B,
      });
      expect(openedByLaptop.statusCode).toBe(200);
      expect(new SaveSlotsStore(server.database).findSave('number-game', 1)?.lockedDeviceId).toBe(
        DEVICE_B['x-device-id'],
      );

      const phoneMove = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
        body: { move: MATCH, moveNumber: 0 },
      });
      expect(phoneMove.statusCode).toBe(409);
      expect(phoneMove.json()).toMatchObject({ error: 'opened-elsewhere' });

      const phoneRetry = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
        body: { move: MATCH, moveNumber: 0 },
      });
      expect(phoneRetry.statusCode).toBe(409);
      expect(phoneRetry.json()).toMatchObject({ error: 'opened-elsewhere' });

      const laptopMove = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_B,
        body: { move: MATCH, moveNumber: 0 },
      });
      expect(laptopMove.statusCode).toBe(200);

      const listed = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/slots',
      });
      expect(listed.statusCode).toBe(200);
      expect(new SaveSlotsStore(server.database).findSave('number-game', 1)?.lockedDeviceId).toBe(
        DEVICE_B['x-device-id'],
      );
    } finally {
      await server.close();
    }
  });
});

describe('SYS-29 Move route', () => {
  it('SYS_29_applies_a_move_once_and_refuses_repeats_and_out_of_order_numbers', async () => {
    const server = await startServerWithSave();
    try {
      expect(
        (
          await server.app.inject({
            method: 'POST',
            url: server.movesUrl,
            headers: DEVICE_A,
            body: { move: MATCH, moveNumber: 0 },
          })
        ).json(),
      ).toEqual({ gameOver: false });
      expect(
        (
          await server.app.inject({
            method: 'POST',
            url: server.movesUrl,
            headers: DEVICE_A,
            body: { move: MATCH, moveNumber: 0 },
          })
        ).json(),
      ).toEqual({ gameOver: false });
      const opened = await server.app.inject({
        method: 'POST',
        url: server.openUrl,
        headers: DEVICE_A,
      });
      expect(opened.json()).toMatchObject({ moveCount: 1 });

      const outOfOrder = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
        body: { move: MATCH, moveNumber: 2 },
      });
      expect(outOfOrder.statusCode).toBe(409);
      expect(outOfOrder.json()).toMatchObject({ error: 'move-out-of-order' });
    } finally {
      await server.close();
    }
  });

  it('SYS_29_refuses_bad_moves_and_stale_save_ids_with_the_documented_codes', async () => {
    const server = await startServerWithSave();
    try {
      const invalidMove = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
        body: { move: { type: 'match' }, moveNumber: 0 },
      });
      expect(invalidMove.statusCode).toBe(400);
      expect(invalidMove.json()).toMatchObject({ error: 'invalid-move' });

      const refused = await server.app.inject({
        method: 'POST',
        url: server.movesUrl,
        headers: DEVICE_A,
        body: { move: { type: 'match', firstIndex: 0, secondIndex: 2 }, moveNumber: 0 },
      });
      expect(refused.statusCode).toBe(422);
      expect(refused.json()).toEqual({
        error: 'move-refused',
        message: 'Move refused: empty-cell',
        reason: 'empty-cell',
      });

      const stale = await server.app.inject({
        method: 'POST',
        url: '/api/games/number-game/slots/1/saves/123e4567-e89b-12d3-a456-426614174099/moves',
        headers: DEVICE_B,
        body: { move: MATCH, moveNumber: 0 },
      });
      expect(stale.statusCode).toBe(410);
      expect(stale.json()).toMatchObject({ error: 'save-gone' });
    } finally {
      await server.close();
    }
  });

  it('SYS_29_applies_add_numbers_and_hint_moves_like_any_other_move', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      await server.app.inject({
        method: 'POST',
        url: '/api/players',
        body: { playerId: 'Sam' },
      });
      const state = numberGameState({
        cells: cellsFromRows(['1234567891', '2345678912']),
        addNumbersLeft: 5,
        hintsLeft: 3,
      });
      const saveId = insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state,
        saveId: NUMBER_SAVE_ID,
      });
      const movesUrl = `/api/games/number-game/slots/1/saves/${saveId}/moves`;
      const hintMove = await server.app.inject({
        method: 'POST',
        url: movesUrl,
        headers: DEVICE_A,
        body: { move: { type: 'hint' }, moveNumber: 0 },
      });
      expect(hintMove.statusCode).toBe(200);
      const expectedHint = applyHint(state);
      if (!expectedHint.accepted) {
        throw new Error('The SYS-29 hint move must be accepted by the rules');
      }
      const addNumbersMove = await server.app.inject({
        method: 'POST',
        url: movesUrl,
        headers: DEVICE_A,
        body: { move: { type: 'add-numbers' }, moveNumber: 1 },
      });
      expect(addNumbersMove.statusCode).toBe(200);
      const expectedAddNumbers = applyAddNumbers(expectedHint.state);
      if (!expectedAddNumbers.accepted) {
        throw new Error('The SYS-29 Add Numbers move must be accepted by the rules');
      }
      const opened = await server.app.inject({
        method: 'POST',
        url: `/api/games/number-game/slots/1/saves/${saveId}/open`,
        headers: DEVICE_A,
      });
      expect(opened.json()).toMatchObject({ moveCount: 2 });
      expect(opened.json<{ state: unknown }>().state).toEqual(expectedAddNumbers.state);
    } finally {
      await server.close();
    }
  });

  it('SYS_29_records_one_single_player_result_and_frees_the_slot_when_a_move_ends_the_game', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      await server.app.inject({
        method: 'POST',
        url: '/api/players',
        body: { playerId: 'Sam' },
      });
      const saveId = insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state: numberGameState({
          cells: cellsFromRows(['11........', '23........']),
          addNumbersLeft: 0,
        }),
        saveId: NUMBER_SAVE_ID,
      });
      const moved = await server.app.inject({
        method: 'POST',
        url: `/api/games/number-game/slots/1/saves/${saveId}/moves`,
        headers: DEVICE_A,
        body: { move: MATCH, moveNumber: 0 },
      });
      expect(moved.statusCode).toBe(200);
      expect(moved.json()).toMatchObject({
        gameOver: true,
        result: {
          playerId: 'Sam',
          category: 'normal',
          details: { stage: 1, difficulty: 'normal' },
        },
      });
      expect(new SaveSlotsStore(server.database).findSave('number-game', 1)).toBeNull();
      expect(new HighScoresStore(server.database).listTopResults('number-game', null)).toHaveLength(
        1,
      );
    } finally {
      await server.close();
    }
  });
});
