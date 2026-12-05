import { describe, expect, it } from 'vitest';
import { HighScoresStore } from '../../apps/server/src/database/high-scores-store.js';
import { SaveSlotsStore } from '../../apps/server/src/database/save-slots-store.js';
import { startInMemoryServer } from '../helpers/server.js';
import { cellsFromRows } from '../../packages/number-game/src/test-support.js';
import { applyAddNumbers, applyHint, applyMatch } from '@local/number-game';
import { DEVICE_A, DEVICE_B, NUMBER_SAVE_ID, insertSave, numberGameState } from '../helpers/m2.js';

const MATCH = { type: 'match', firstIndex: 0, secondIndex: 1 } as const;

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
});

describe('SYS-5 Number Game move saving', () => {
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
