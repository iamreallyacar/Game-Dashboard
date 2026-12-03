import { describe, expect, it } from 'vitest';
import { startInMemoryServer } from '../helpers/server.js';

describe('SYS-27 Health and player routes', () => {
  it('SYS_27_reports_health_and_manages_player_ids', async () => {
    const server = await startInMemoryServer();
    try {
      const health = await server.app.inject({ method: 'GET', url: '/api/health' });
      expect(health.statusCode).toBe(200);
      expect(health.json()).toEqual({ status: 'ok' });

      for (const playerId of ['Sam', 'Ana']) {
        const created = await server.app.inject({
          method: 'POST',
          url: '/api/players',
          body: { playerId },
        });
        expect(created.statusCode).toBe(201);
        expect(created.json()).toEqual({ playerId });
      }
      const list = await server.app.inject({ method: 'GET', url: '/api/players' });
      expect(list.json()).toEqual({ playerIds: ['Ana', 'Sam'] });

      const duplicate = await server.app.inject({
        method: 'POST',
        url: '/api/players',
        body: { playerId: 'sam' },
      });
      expect(duplicate.statusCode).toBe(409);
      expect(duplicate.json()).toMatchObject({ error: 'player-exists' });
      const unchanged = await server.app.inject({ method: 'GET', url: '/api/players' });
      expect(unchanged.json()).toEqual({ playerIds: ['Ana', 'Sam'] });

      for (const playerId of ['', 'a'.repeat(25), 'Sam/Lee']) {
        const invalid = await server.app.inject({
          method: 'POST',
          url: '/api/players',
          body: { playerId },
        });
        expect(invalid.statusCode).toBe(400);
        expect(invalid.json()).toMatchObject({ error: 'invalid-request' });
      }
    } finally {
      await server.close();
    }
  });
});
