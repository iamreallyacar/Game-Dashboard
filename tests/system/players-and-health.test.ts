import { describe, expect, it } from 'vitest';
import { DEVICE_B } from '../helpers/game-fixtures.js';
import { startInMemoryServer } from '../helpers/server.js';

describe('SYS-2 Player IDs without passwords', () => {
  it('SYS_2_creates_lists_and_picks_shared_player_ids_without_authentication', async () => {
    const server = await startInMemoryServer();
    try {
      const empty = await server.app.inject({ method: 'GET', url: '/api/players' });
      expect(empty.json()).toEqual({ playerIds: [] });

      const sam = await server.app.inject({
        method: 'POST',
        url: '/api/players',
        body: { playerId: 'Sam' },
      });
      expect(sam.statusCode).toBe(201);
      expect(sam.json()).toEqual({ playerId: 'Sam' });

      const fromSecondDevice = await server.app.inject({
        method: 'GET',
        url: '/api/players',
        headers: DEVICE_B,
      });
      expect(fromSecondDevice.statusCode).toBe(200);
      expect(fromSecondDevice.json()).toEqual({ playerIds: ['Sam'] });
      expect(fromSecondDevice.headers['www-authenticate']).toBeUndefined();
      expect(sam.headers['set-cookie']).toBeUndefined();
    } finally {
      await server.close();
    }
  });

  it('SYS_2_refuses_names_that_differ_only_in_letter_case_or_break_the_syntax', async () => {
    const server = await startInMemoryServer();
    try {
      await server.app.inject({ method: 'POST', url: '/api/players', body: { playerId: 'Sam' } });
      await server.app.inject({
        method: 'POST',
        url: '/api/players',
        body: { playerId: 'Élodie' },
      });
      for (const playerId of ['sam', 'élodie']) {
        const duplicate = await server.app.inject({
          method: 'POST',
          url: '/api/players',
          body: { playerId },
        });
        expect(duplicate.statusCode).toBe(409);
        expect(duplicate.json()).toMatchObject({ error: 'player-exists' });
      }
      for (const playerId of ['', ' Sam', 'Sam  Lee', 'a'.repeat(25)]) {
        const invalid = await server.app.inject({
          method: 'POST',
          url: '/api/players',
          body: { playerId },
        });
        expect(invalid.statusCode).toBe(400);
        expect(invalid.json()).toMatchObject({ error: 'invalid-request' });
      }
      const list = await server.app.inject({ method: 'GET', url: '/api/players' });
      expect(list.json()).toEqual({ playerIds: ['Sam', 'Élodie'] });
    } finally {
      await server.close();
    }
  });
});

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
