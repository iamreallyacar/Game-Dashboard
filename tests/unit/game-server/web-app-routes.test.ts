import { join } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import Fastify from 'fastify';
import { describe, expect, it, vi } from 'vitest';
import { registerErrorHandler } from '../../../apps/server/src/http-error.js';
import { registerHealthRoutes } from '../../../apps/server/src/routes/health-routes.js';
import { registerWebAppRoutes } from '../../../apps/server/src/routes/web-app-routes.js';
import { makeWebAppDir, startInMemoryServer } from '../../helpers/server.js';

describe('routes/web-app-routes', () => {
  it('routes_web-app-routes_serves_static_assets_and_index_for_page_paths', async () => {
    const webAppDir = makeWebAppDir();
    mkdirSync(join(webAppDir, 'assets'));
    writeFileSync(join(webAppDir, 'assets', 'app.js'), 'console.log("asset");');
    const server = await startInMemoryServer({ webAppDir });
    const asset = await server.app.inject({ method: 'GET', url: '/assets/app.js' });
    expect(asset.statusCode).toBe(200);
    expect(asset.body).toContain('console.log("asset")');
    const page = await server.app.inject({ method: 'GET', url: '/games/number-game' });
    expect(page.statusCode).toBe(200);
    expect(page.body).toContain('Game Dashboard');
    await server.close();
  });

  it('routes_web-app-routes_returns_json_404_for_api_unknown_and_non_get_requests', async () => {
    const withBuild = await startInMemoryServer({ webAppDir: makeWebAppDir() });
    try {
      for (const request of [
        { method: 'GET' as const, url: '/api' },
        { method: 'GET' as const, url: '/api?check=1' },
        { method: 'GET' as const, url: '/api/nothing' },
        { method: 'POST' as const, url: '/games/number-game' },
      ]) {
        const response = await withBuild.app.inject(request);
        expect(response.statusCode).toBe(404);
        expect(response.json()).toMatchObject({ error: 'not-found' });
      }
    } finally {
      await withBuild.close();
    }
  });

  it('routes_web-app-routes_warns_and_keeps_the_api_when_the_build_is_missing', async () => {
    // A fresh app registers the web app routes once, so this branch is tested without
    // registering a second root 404 handler.
    const withoutBuild = Fastify({ logger: false }).withTypeProvider<TypeBoxTypeProvider>();
    registerErrorHandler(withoutBuild);
    registerHealthRoutes(withoutBuild);
    const warn = vi.spyOn(withoutBuild.log, 'warn').mockImplementation(() => undefined);
    try {
      await registerWebAppRoutes(withoutBuild, join(makeWebAppDir(), 'missing'));
      expect(warn).toHaveBeenCalled();
      const page = await withoutBuild.inject({ method: 'GET', url: '/games/number-game' });
      expect(page.statusCode).toBe(404);
      expect(page.json()).toMatchObject({ error: 'not-found' });
      const health = await withoutBuild.inject({ method: 'GET', url: '/api/health' });
      expect(health.statusCode).toBe(200);
    } finally {
      await withoutBuild.close();
    }
  });
});
