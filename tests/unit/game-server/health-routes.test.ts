import { describe, expect, it } from 'vitest';
import { startInMemoryServer } from '../../helpers/server.js';

describe('routes/health-routes', () => {
  it('routes_health-routes_serves_health_without_authentication', async () => {
    const server = await startInMemoryServer();
    const response = await server.app.inject({ method: 'GET', url: '/api/health' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok' });
    expect(response.headers['www-authenticate']).toBeUndefined();
    await server.close();
  });
});
