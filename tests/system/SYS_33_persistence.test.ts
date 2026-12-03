import { chmodSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { runBuiltServerUntilExit, startBuiltServer } from '../helpers/server.js';

const tempFolders: string[] = [];

function makeTempFolder(): string {
  const folder = mkdtempSync(join(tmpdir(), 'game-dashboard-persistence-'));
  tempFolders.push(folder);
  return folder;
}

afterEach(() => {
  for (const folder of tempFolders.splice(0)) {
    chmodSync(folder, 0o700);
    rmSync(folder, { recursive: true, force: true });
  }
});

describe('SYS-33 Data directory and persistence', () => {
  it('REQ_21_2_SYS_33_creates_a_missing_data_folder_and_keeps_players_across_a_restart', async () => {
    const dataDir = join(makeTempFolder(), 'nested', 'data');
    const first = await startBuiltServer({ dataDir });
    try {
      const created = await fetch(`${first.baseUrl}/api/players`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ playerId: 'Sam' }),
      });
      expect(created.status).toBe(201);
    } finally {
      await first.stop();
    }

    const second = await startBuiltServer({ dataDir });
    try {
      const players = await fetch(`${second.baseUrl}/api/players`);
      expect(await players.json()).toEqual({ playerIds: ['Sam'] });
    } finally {
      await second.stop();
    }
  }, 30_000);

  it.skipIf(process.getuid?.() === 0)(
    'SYS_33_stops_startup_when_the_data_folder_is_not_writable',
    async () => {
      const dataDir = makeTempFolder();
      chmodSync(dataDir, 0o500);
      const result = await runBuiltServerUntilExit({ DATA_DIR: dataDir });
      expect(result.exitCode).not.toBe(0);
      expect(result.output).toContain(dataDir);
      expect(result.output).toContain(String(process.getuid?.()));
    },
    30_000,
  );
});
