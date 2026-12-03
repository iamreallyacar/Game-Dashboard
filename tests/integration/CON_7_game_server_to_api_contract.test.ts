import { afterEach, describe, expect, it, vi } from 'vitest';
import { startHttpServer } from '../helpers/server.js';

const realFetch = globalThis.fetch.bind(globalThis);

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('CON-7 Game Server to API Contract', () => {
  it('CON_7_server_checks_requests_with_the_shared_contract_and_returns_the_shared_error_body', async () => {
    const server = await startHttpServer();
    try {
      const invalid = await realFetch(`${server.baseUrl}/api/players`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ playerId: '' }),
      });
      expect(invalid.status).toBe(400);
      const body: unknown = await invalid.json();
      expect(body).toMatchObject({ error: 'invalid-request' });
      expect(body).not.toHaveProperty('reason');

      const valid = await realFetch(`${server.baseUrl}/api/players`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ playerId: 'Sam' }),
      });
      expect(valid.status).toBe(201);
      expect(await valid.json()).toEqual({ playerId: 'Sam' });
    } finally {
      await server.close();
    }
  });
});
