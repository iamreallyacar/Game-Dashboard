import { describe, expect, it } from 'vitest';
import {
  DEVICE_A,
  DEVICE_B,
  insertSave,
  NUMBER_SAVE_ID,
  numberGameState,
} from '../helpers/game-fixtures.js';
import { makeWebAppDir, startInMemoryServer } from '../helpers/server.js';

function saveUrl(slotNumber: number, saveId: string): string {
  return `/api/games/number-game/slots/${String(slotNumber)}/saves/${saveId}`;
}

describe('SYS-26 HTTP conventions and error codes', () => {
  it('SYS_26_uses_json_bodies_and_one_error_shape_for_invalid_requests', async () => {
    const server = await startInMemoryServer({ webAppDir: makeWebAppDir() });
    try {
      const invalidPlayer = await server.app.inject({
        method: 'POST',
        url: '/api/players',
        body: { playerId: '' },
      });
      expect(invalidPlayer.statusCode).toBe(400);
      expect(invalidPlayer.json()).toEqual({
        error: 'invalid-request',
        message: expect.any(String) as unknown,
      });

      const malformed = await server.app.inject({
        method: 'POST',
        url: '/api/players',
        headers: { 'content-type': 'application/json' },
        body: '{"playerId": ',
      });
      expect(malformed.statusCode).toBe(400);
      expect(malformed.json()).toMatchObject({ error: 'invalid-request' });

      const unknownApi = await server.app.inject({ method: 'GET', url: '/api/unknown' });
      expect(unknownApi.statusCode).toBe(404);
      expect(unknownApi.json()).toMatchObject({ error: 'not-found' });

      const unknownGame = await server.app.inject({
        method: 'POST',
        url: '/api/games/chess/slots/1',
        headers: DEVICE_A,
        body: { playerId: 'Sam', options: {} },
      });
      expect(unknownGame.statusCode).toBe(404);
      expect(unknownGame.json()).toMatchObject({ error: 'unknown-game' });
    } finally {
      await server.close();
    }
  });

  it('SYS_26_requires_the_device_header_and_enforces_save_identifier_shape', async () => {
    const server = await startInMemoryServer();
    try {
      const noHeader = await server.app.inject({
        method: 'POST',
        url: '/api/games/number-game/slots/1',
        body: { playerId: 'Sam', options: {} },
      });
      expect(noHeader.statusCode).toBe(400);
      expect(noHeader.json()).toMatchObject({ error: 'invalid-request' });

      const badHeader = await server.app.inject({
        method: 'POST',
        url: '/api/games/number-game/slots/1',
        headers: { 'x-device-id': 'bad id!' },
        body: { playerId: 'Sam', options: {} },
      });
      expect(badHeader.statusCode).toBe(400);
      expect(badHeader.json()).toMatchObject({ error: 'invalid-request' });

      const uppercaseSaveId = await server.app.inject({
        method: 'POST',
        url: `/api/games/number-game/slots/1/saves/${NUMBER_SAVE_ID.toUpperCase()}/open`,
        headers: DEVICE_A,
      });
      expect(uppercaseSaveId.statusCode).toBe(400);
      expect(uppercaseSaveId.json()).toMatchObject({ error: 'invalid-request' });
    } finally {
      await server.close();
    }
  });

  it('SYS_26_returns_the_documented_code_status_and_message_for_each_M2_failure', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      await server.app.inject({ method: 'POST', url: '/api/players', body: { playerId: 'Sam' } });
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state: numberGameState(),
        saveId: NUMBER_SAVE_ID,
        lockedDeviceId: DEVICE_A['x-device-id'],
      });

      const cases: readonly {
        readonly method: 'GET' | 'POST' | 'DELETE';
        readonly url: string;
        readonly headers?: Record<string, string>;
        readonly body?: Record<string, unknown>;
        readonly status: number;
        readonly error: string;
        readonly reason?: string;
      }[] = [
        {
          method: 'POST',
          url: '/api/players',
          body: { playerId: 'sam' },
          status: 409,
          error: 'player-exists',
        },
        {
          method: 'POST',
          url: '/api/games/number-game/slots/2',
          body: { playerId: 'Sam', options: { difficulty: 'easy' } },
          status: 400,
          error: 'invalid-request',
        },
        {
          method: 'POST',
          url: '/api/games/number-game/slots/2',
          headers: DEVICE_A,
          body: { playerId: 'Nobody', options: { difficulty: 'easy' } },
          status: 404,
          error: 'unknown-player',
        },
        {
          method: 'POST',
          url: '/api/games/number-game/slots/2',
          headers: DEVICE_A,
          body: { playerId: 'Sam', options: { difficulty: 'extreme' } },
          status: 400,
          error: 'invalid-options',
        },
        {
          method: 'POST',
          url: '/api/games/chess/slots/2',
          headers: DEVICE_A,
          body: { playerId: 'Sam', options: { difficulty: 'easy' } },
          status: 404,
          error: 'unknown-game',
        },
        {
          method: 'POST',
          url: '/api/games/number-game/slots/4',
          headers: DEVICE_A,
          body: { playerId: 'Sam', options: { difficulty: 'easy' } },
          status: 404,
          error: 'unknown-slot',
        },
        {
          method: 'POST',
          url: `${saveUrl(1, NUMBER_SAVE_ID)}/open`,
          headers: DEVICE_B,
          status: 200,
          error: '',
        },
        {
          method: 'POST',
          url: `${saveUrl(1, NUMBER_SAVE_ID)}/moves`,
          headers: DEVICE_A,
          body: { move: { type: 'hint' }, moveNumber: 0 },
          status: 409,
          error: 'opened-elsewhere',
        },
        {
          method: 'POST',
          url: `${saveUrl(1, NUMBER_SAVE_ID)}/moves`,
          headers: DEVICE_B,
          body: { move: { type: 'hint' }, moveNumber: 9 },
          status: 409,
          error: 'move-out-of-order',
        },
        {
          method: 'POST',
          url: `${saveUrl(1, NUMBER_SAVE_ID)}/moves`,
          headers: DEVICE_B,
          body: { move: { type: 'match' }, moveNumber: 0 },
          status: 400,
          error: 'invalid-move',
        },
        {
          method: 'POST',
          url: `${saveUrl(1, NUMBER_SAVE_ID)}/moves`,
          headers: DEVICE_B,
          body: { move: { type: 'match', firstIndex: 0, secondIndex: 2 }, moveNumber: 0 },
          status: 422,
          error: 'move-refused',
          reason: 'empty-cell',
        },
        {
          method: 'POST',
          url: `${saveUrl(2, NUMBER_SAVE_ID)}/open`,
          headers: DEVICE_A,
          status: 410,
          error: 'save-gone',
        },
        {
          method: 'POST',
          url: `${saveUrl(1, 'not-a-save-id')}/open`,
          headers: DEVICE_A,
          status: 400,
          error: 'invalid-request',
        },
        {
          method: 'DELETE',
          url: saveUrl(1, 'not-a-save-id'),
          status: 400,
          error: 'invalid-request',
        },
        {
          method: 'GET',
          url: '/api/games/number-game/high-scores?category=extreme',
          status: 400,
          error: 'unknown-category',
        },
        {
          method: 'GET',
          url: '/api/games/number-game/personal-bests/Nobody',
          status: 404,
          error: 'unknown-player',
        },
        {
          method: 'GET',
          url: '/api/games/number-game/high-scores?limit=0',
          status: 400,
          error: 'invalid-request',
        },
        { method: 'GET', url: '/api/unknown', status: 404, error: 'not-found' },
      ];

      for (const testCase of cases) {
        const response = await server.app.inject({
          method: testCase.method,
          url: testCase.url,
          ...(testCase.headers === undefined ? {} : { headers: testCase.headers }),
          ...(testCase.body === undefined ? {} : { body: testCase.body }),
        });
        expect(response.statusCode, `${testCase.method} ${testCase.url}`).toBe(testCase.status);
        if (testCase.status === 200) {
          continue;
        }
        const body = response.json<{ error: string; message: string; reason?: string }>();
        expect(body.error).toBe(testCase.error);
        expect(typeof body.message).toBe('string');
        expect(body.message.length).toBeGreaterThan(0);
        if (testCase.reason !== undefined) {
          expect(body.reason).toBe(testCase.reason);
        }
      }

      const malformedJson = await server.app.inject({
        method: 'POST',
        url: '/api/players',
        headers: { 'content-type': 'application/json' },
        payload: '{"playerId":',
      });
      expect(malformedJson.statusCode).toBe(400);
      expect(malformedJson.json()).toMatchObject({ error: 'invalid-request' });
    } finally {
      await server.close();
    }
  });
});
