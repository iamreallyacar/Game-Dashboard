import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { makeWebAppDir, startInMemoryServer } from '../helpers/server.js';

describe('SYS-31 Serve the browser app from the same address', () => {
  it('SYS_31_serves_the_entry_page_for_page_paths_and_json_for_api_paths', async () => {
    const server = await startInMemoryServer({ webAppDir: makeWebAppDir() });
    try {
      for (const path of ['/', '/games/number-game', '/games/number-game/load']) {
        const page = await server.app.inject({ method: 'GET', url: path });
        expect(page.statusCode).toBe(200);
        expect(page.body).toContain('Game Dashboard');
      }
      const unknownApi = await server.app.inject({ method: 'GET', url: '/api/unknown' });
      expect(unknownApi.statusCode).toBe(404);
      expect(unknownApi.json()).toMatchObject({ error: 'not-found' });
      const nonGet = await server.app.inject({ method: 'POST', url: '/games/number-game' });
      expect(nonGet.statusCode).toBe(404);
      expect(nonGet.json()).toMatchObject({ error: 'not-found' });
    } finally {
      await server.close();
    }
  });

  it('SYS_31_serves_only_the_api_when_the_browser_build_is_missing', async () => {
    const server = await startInMemoryServer({ webAppDir: join(makeWebAppDir(), 'missing') });
    try {
      const page = await server.app.inject({ method: 'GET', url: '/games/number-game' });
      expect(page.statusCode).toBe(404);
      expect(page.json()).toMatchObject({ error: 'not-found' });
      const health = await server.app.inject({ method: 'GET', url: '/api/health' });
      expect(health.statusCode).toBe(200);
    } finally {
      await server.close();
    }
  });
});
