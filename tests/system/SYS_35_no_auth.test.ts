import { describe, expect, it } from 'vitest';
import { makeWebAppDir, startInMemoryServer } from '../helpers/server.js';

describe('SYS-35 Trusted local network without accounts', () => {
  it('SYS_35_serves_pages_and_api_requests_without_a_sign_in_or_password', async () => {
    const server = await startInMemoryServer({ webAppDir: makeWebAppDir() });
    try {
      const responses = [
        await server.app.inject({ method: 'GET', url: '/' }),
        await server.app.inject({ method: 'GET', url: '/api/health' }),
        await server.app.inject({ method: 'GET', url: '/api/players' }),
        await server.app.inject({
          method: 'POST',
          url: '/api/players',
          body: { playerId: 'Sam' },
        }),
      ];
      for (const response of responses) {
        expect(response.statusCode).not.toBe(401);
        expect(response.statusCode).not.toBe(403);
        expect(response.headers['www-authenticate']).toBeUndefined();
      }
      const list = await server.app.inject({ method: 'GET', url: '/api/players' });
      expect(list.json()).toEqual({ playerIds: ['Sam'] });
    } finally {
      await server.close();
    }
  });
});
