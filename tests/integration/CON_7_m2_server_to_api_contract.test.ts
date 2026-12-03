import { checkContractValue, openedSaveResponseSchema } from '@local/game-server-api';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { startHttpServer } from '../helpers/server.js';

const realFetch = globalThis.fetch.bind(globalThis);

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('CON-7 Game Server to API Contract M2', () => {
  it('CON_7_server_returns_the_shared_opened_save_and_error_shapes', async () => {
    const server = await startHttpServer({ saveSlotsPerGame: 3 });
    try {
      await realFetch(`${server.baseUrl}/api/players`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ playerId: 'Sam' }),
      });
      const started = await realFetch(`${server.baseUrl}/api/games/number-game/slots/1`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-device-id': 'device-aaaa' },
        body: JSON.stringify({ playerId: 'Sam', options: { difficulty: 'easy' } }),
      });
      expect(started.status).toBe(201);
      expect(checkContractValue(openedSaveResponseSchema, await started.json()).ok).toBe(true);

      const invalid = await realFetch(`${server.baseUrl}/api/games/number-game/slots/2`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-device-id': 'device-aaaa' },
        body: JSON.stringify({ playerId: 'Sam', options: { difficulty: 'extreme' } }),
      });
      expect(invalid.status).toBe(400);
      const body = (await invalid.json()) as { error?: unknown; message?: unknown };
      expect(body.error).toBe('invalid-options');
      expect(String(body.message)).toContain('invalid');
    } finally {
      await server.close();
    }
  });
});
