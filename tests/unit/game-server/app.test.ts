import { describe, expect, it } from 'vitest';
import { makeWebAppDir, startInMemoryServer } from '../../helpers/server.js';

describe('app', () => {
  it('app_builds_a_server_with_health_players_pages_and_no_authentication', async () => {
    const server = await startInMemoryServer({ webAppDir: makeWebAppDir() });
    const health = await server.app.inject({ method: 'GET', url: '/api/health' });
    expect(health.statusCode).toBe(200);
    const players = await server.app.inject({ method: 'GET', url: '/api/players' });
    expect(players.statusCode).toBe(200);
    const page = await server.app.inject({ method: 'GET', url: '/' });
    expect(page.statusCode).toBe(200);
    const unknownApi = await server.app.inject({ method: 'GET', url: '/api/unknown' });
    expect(unknownApi.statusCode).toBe(404);
    for (const response of [health, players, page, unknownApi]) {
      expect([200, 404]).toContain(response.statusCode);
      expect(response.statusCode).not.toBe(401);
      expect(response.statusCode).not.toBe(403);
    }
    await server.close();
  });
});
