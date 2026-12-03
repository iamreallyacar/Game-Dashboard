import { describe, expect, it } from 'vitest';
import { makeWebAppDir, startInMemoryServer } from '../helpers/server.js';

const VALID_SAVE_ID = '123e4567-e89b-12d3-a456-426614174000';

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
        headers: { 'x-device-id': 'device-aaaa' },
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
        url: `/api/games/number-game/slots/1/saves/${VALID_SAVE_ID.toUpperCase()}/open`,
        headers: { 'x-device-id': 'device-aaaa' },
      });
      expect(uppercaseSaveId.statusCode).toBe(400);
      expect(uppercaseSaveId.json()).toMatchObject({ error: 'invalid-request' });
    } finally {
      await server.close();
    }
  });
});
