import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { ConfigError } from '../../../apps/server/src/config.js';
import { startGameServer } from '../../../apps/server/src/start-game-server.js';
import { makeWebAppDir, reservePort } from '../../helpers/server.js';

const tempFolders: string[] = [];

function makeTempFolder(): string {
  const folder = mkdtempSync(join(tmpdir(), 'game-dashboard-start-server-'));
  tempFolders.push(folder);
  return folder;
}

afterEach(() => {
  for (const folder of tempFolders.splice(0)) {
    rmSync(folder, { recursive: true, force: true });
  }
});

function listen(server: Server): Promise<number> {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (address === null || typeof address === 'string') {
        reject(new Error('The blocking test server did not report a TCP port'));
        return;
      }
      resolve(address.port);
    });
  });
}

function close(server: Server): Promise<void> {
  return new Promise((resolve, reject) => {
    server.close((error) => {
      if (error === undefined) {
        resolve();
      } else {
        reject(error);
      }
    });
  });
}

describe('start-game-server (CON-12, SYS-34)', () => {
  it('start-game-server_starts_on_the_configured_host_and_port_answers_health_and_closes_the_app_and_database', async () => {
    const dataDir = makeTempFolder();
    const port = await reservePort();
    const running = await startGameServer({
      env: {
        HOST: '127.0.0.1',
        PORT: String(port),
        DATA_DIR: dataDir,
        SAVE_SLOTS_PER_GAME: '7',
      },
      webAppDir: makeWebAppDir(),
      logRequests: false,
    });

    try {
      expect(running.config).toEqual({
        host: '127.0.0.1',
        port,
        dataDir,
        saveSlotsPerGame: 7,
      });

      const health = await fetch(`http://127.0.0.1:${String(port)}/api/health`);
      expect(health.status).toBe(200);
      expect(await health.json()).toEqual({ status: 'ok' });

      const slots = await fetch(`http://127.0.0.1:${String(port)}/api/games/number-game/slots`);
      expect(slots.status).toBe(200);
      const slotBody = (await slots.json()) as { slots: unknown[] };
      expect(slotBody.slots).toHaveLength(7);
    } finally {
      await running.close();
    }

    expect(() => running.database.prepare('SELECT 1')).toThrow();
  }, 30_000);

  it('start-game-server_throws_ConfigError_before_opening_the_database_for_an_invalid_setting', async () => {
    const dataDir = join(makeTempFolder(), 'data');
    const starting = startGameServer({
      env: { PORT: '0', DATA_DIR: dataDir },
      webAppDir: makeWebAppDir(),
      logRequests: false,
    });

    await expect(starting).rejects.toBeInstanceOf(ConfigError);
    expect(existsSync(dataDir)).toBe(false);
  }, 30_000);

  it('start-game-server_closes_the_database_and_starts_no_listener_when_listen_fails', async () => {
    const blocker = createServer((_request, response) => {
      response.writeHead(200, { 'content-type': 'text/plain' });
      response.end('held');
    });
    const port = await listen(blocker);
    const dataDir = makeTempFolder();

    try {
      await expect(
        startGameServer({
          env: { HOST: '127.0.0.1', PORT: String(port), DATA_DIR: dataDir },
          webAppDir: makeWebAppDir(),
          logRequests: false,
        }),
      ).rejects.toThrow();

      const held = await fetch(`http://127.0.0.1:${String(port)}/api/health`);
      expect(await held.text()).toBe('held');

      expect(existsSync(join(dataDir, 'number-game-dashboard.sqlite'))).toBe(true);
      expect(
        readdirSync(dataDir).some(
          (fileName) => fileName.endsWith('-wal') || fileName.endsWith('-shm'),
        ),
      ).toBe(false);
    } finally {
      await close(blocker);
    }
  }, 30_000);
});
