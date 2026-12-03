import { chmodSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  REPO_ROOT,
  reservePort,
  runBuiltServerUntilExit,
  startBuiltServer,
} from '../helpers/server.js';

const tempFolders: string[] = [];

function makeTempFolder(): string {
  const folder = mkdtempSync(join(tmpdir(), 'game-dashboard-config-'));
  tempFolders.push(folder);
  return folder;
}

afterEach(() => {
  for (const folder of tempFolders.splice(0)) {
    chmodSync(folder, 0o700);
    rmSync(folder, { recursive: true, force: true });
  }
});

describe('SYS-32 Environment configuration', () => {
  it('REQ_21_2_SYS_32_starts_on_the_configured_port', async () => {
    const port = await reservePort();
    const server = await startBuiltServer({ dataDir: makeTempFolder(), port });
    try {
      expect(server.baseUrl).toContain(String(port));
      const health = await fetch(`${server.baseUrl}/api/health`);
      expect(health.status).toBe(200);
    } finally {
      await server.stop();
    }
  }, 30_000);

  it('SYS_32_stops_startup_for_empty_or_out_of_range_values', async () => {
    for (const [env, setting, range] of [
      [{ PORT: '0' }, 'PORT', '1 to 65535'],
      [{ PORT: 'abc' }, 'PORT', '1 to 65535'],
      [{ SAVE_SLOTS_PER_GAME: '101' }, 'SAVE_SLOTS_PER_GAME', '1 to 100'],
      [{ PORT: '' }, 'PORT', ''],
    ] as const) {
      const result = await runBuiltServerUntilExit(env);
      expect(result.exitCode).not.toBe(0);
      expect(result.output).toContain(setting);
      if (range !== '') {
        expect(result.output).toContain(range);
      }
    }
  }, 30_000);

  it('REQ_21_3_SYS_32_documents_every_setting_with_its_purpose_and_default', () => {
    const guide = readFileSync(join(REPO_ROOT, 'GUIDE.md'), 'utf8');
    for (const [name, defaultValue] of [
      ['HOST', '0.0.0.0'],
      ['PORT', '3000'],
      ['DATA_DIR', './data'],
      ['SAVE_SLOTS_PER_GAME', '10'],
    ] as const) {
      const row = guide
        .split('\n')
        .find((line) => line.startsWith(`| \`${name}\` | \`${defaultValue}\` |`));
      expect(row).toBeDefined();
      const purpose = row?.split('|')[3]?.trim();
      expect(purpose?.length).toBeGreaterThan(0);
    }
  });
});
