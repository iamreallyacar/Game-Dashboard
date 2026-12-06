import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { checkContainerRelease, checkDirectInstallRelease } from '../../scripts/release-check.js';
import { REPO_ROOT, startBuiltServer } from '../helpers/server.js';

const tempFolders: string[] = [];

function makeTempFolder(): string {
  const folder = mkdtempSync(join(tmpdir(), 'game-dashboard-release-runtime-'));
  tempFolders.push(folder);
  return folder;
}

function readShipped(fileName: string): string {
  return readFileSync(join(REPO_ROOT, fileName), 'utf8');
}

afterEach(() => {
  for (const folder of tempFolders.splice(0)) {
    rmSync(folder, { recursive: true, force: true });
  }
});

describe('SYS-34 Container runtime and health check', () => {
  it('SYS_34_the_built_server_starts_with_container_like_settings_answers_health_and_keeps_data_across_a_restart', async () => {
    const dataDir = makeTempFolder();

    const first = await startBuiltServer({ dataDir, extraEnv: { HOST: '0.0.0.0' } });
    try {
      const health = await fetch(`${first.baseUrl}/api/health`);
      expect(health.status).toBe(200);
      expect(await health.json()).toEqual({ status: 'ok' });

      const dashboard = await fetch(`${first.baseUrl}/`);
      expect(dashboard.status).toBe(200);
      expect(await dashboard.text()).toContain('Game Dashboard');

      const created = await fetch(`${first.baseUrl}/api/players`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ playerId: 'Container Sam' }),
      });
      expect(created.status).toBe(201);
    } finally {
      await first.stop();
    }

    const second = await startBuiltServer({ dataDir, extraEnv: { HOST: '0.0.0.0' } });
    try {
      const players = await fetch(`${second.baseUrl}/api/players`);
      expect(await players.json()).toEqual({ playerIds: ['Container Sam'] });
    } finally {
      await second.stop();
    }
  }, 60_000);

  it('SYS_34_the_shipped_Dockerfile_compose_and_guide_declare_the_container_route_and_health_probe', () => {
    expect(
      checkContainerRelease(
        readShipped('Dockerfile'),
        readShipped('compose.yaml'),
        readShipped('GUIDE.md'),
      ),
    ).toEqual([]);
  });
});

describe('SYS-37 Linux host with Node.js 24 or newer, or Docker', () => {
  it('SYS_37_the_documented_direct_install_route_builds_and_starts_on_Node_24', async () => {
    expect(Number(process.versions.node.split('.')[0])).toBeGreaterThanOrEqual(24);

    const server = await startBuiltServer({ dataDir: makeTempFolder() });
    try {
      const health = await fetch(`${server.baseUrl}/api/health`);
      expect(health.status).toBe(200);
    } finally {
      await server.stop();
    }
  }, 60_000);

  it('SYS_37_the_shipped_package_and_guide_declare_the_direct_install_route', () => {
    expect(checkDirectInstallRelease(readShipped('package.json'), readShipped('GUIDE.md'))).toEqual(
      [],
    );
  });
});
