import { describe, expect, it } from 'vitest';
import { startInMemoryServer } from '../../helpers/server.js';

describe('routes/player-routes', () => {
  it('routes_player-routes_lists_and_creates_valid_players', async () => {
    const server = await startInMemoryServer();
    const empty = await server.app.inject({ method: 'GET', url: '/api/players' });
    expect(empty.json()).toEqual({ playerIds: [] });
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
    await server.close();
  });

  it('routes_player-routes_rejects_duplicates_in_any_letter_case_with_409', async () => {
    const server = await startInMemoryServer();
    await server.app.inject({ method: 'POST', url: '/api/players', body: { playerId: 'Sam' } });
    for (const playerId of ['sam', 'SAM']) {
      const duplicate = await server.app.inject({
        method: 'POST',
        url: '/api/players',
        body: { playerId },
      });
      expect(duplicate.statusCode).toBe(409);
      expect(duplicate.json()).toMatchObject({ error: 'player-exists' });
    }
    const list = await server.app.inject({ method: 'GET', url: '/api/players' });
    expect(list.json()).toEqual({ playerIds: ['Sam'] });
    await server.close();
  });

  it('routes_player-routes_rejects_invalid_names_and_malformed_json_with_400', async () => {
    const server = await startInMemoryServer();
    for (const playerId of ['', ' Sam', 'Sam ', 'Sam  Lee', 'a'.repeat(25), 'Sam<script>']) {
      const response = await server.app.inject({
        method: 'POST',
        url: '/api/players',
        body: { playerId },
      });
      expect(response.statusCode).toBe(400);
      expect(response.json()).toMatchObject({ error: 'invalid-request' });
    }
    const malformed = await server.app.inject({
      method: 'POST',
      url: '/api/players',
      headers: { 'content-type': 'application/json' },
      body: '{"playerId": ',
    });
    expect(malformed.statusCode).toBe(400);
    expect(malformed.json()).toMatchObject({ error: 'invalid-request' });
    const wrongType = await server.app.inject({
      method: 'POST',
      url: '/api/players',
      headers: { 'content-type': 'text/xml' },
      body: '<playerId>Sam</playerId>',
    });
    expect(wrongType.statusCode).toBe(415);
    await server.close();
  });
});
