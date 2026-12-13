import { chmodSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../../apps/server/src/database/open-database.js';
import { SaveSlotsStore } from '../../apps/server/src/database/save-slots-store.js';
import {
  DEVICE_A,
  FIXED_PLAYED_AT,
  insertResult,
  numberGameResult,
} from '../helpers/game-fixtures.js';
import { makeTempFolder, runBuiltServerUntilExit, startBuiltServer } from '../helpers/server.js';

const tempFolders: string[] = [];

function trackTempFolder(): string {
  const folder = makeTempFolder('game-dashboard-persistence-');
  tempFolders.push(folder);
  return folder;
}

afterEach(() => {
  for (const folder of tempFolders.splice(0)) {
    chmodSync(folder, 0o700);
    rmSync(folder, { recursive: true, force: true });
  }
});

async function createPlayer(baseUrl: string): Promise<void> {
  const response = await fetch(`${baseUrl}/api/players`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ playerId: 'Sam' }),
  });
  expect(response.status).toBe(201);
}

describe('SYS-33 Data directory and persistence', () => {
  it('REQ_21_2_SYS_33_creates_a_missing_data_folder_and_keeps_players_across_a_restart', async () => {
    const dataDir = join(trackTempFolder(), 'nested', 'data');
    const first = await startBuiltServer({ dataDir });
    try {
      await createPlayer(first.baseUrl);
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
      const dataDir = trackTempFolder();
      chmodSync(dataDir, 0o500);
      const result = await runBuiltServerUntilExit({ DATA_DIR: dataDir });
      expect(result.exitCode).not.toBe(0);
      expect(result.output).toContain(dataDir);
      expect(result.output).toContain(String(process.getuid?.()));
    },
    30_000,
  );

  it('SYS_33_keeps_saves_and_high_scores_across_a_restart', async () => {
    const dataDir = join(trackTempFolder(), 'nested', 'data');
    const first = await startBuiltServer({ dataDir });
    try {
      await createPlayer(first.baseUrl);
      const started = await fetch(`${first.baseUrl}/api/games/number-game/slots/1`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...DEVICE_A },
        body: JSON.stringify({ playerId: 'Sam', options: { difficulty: 'easy' } }),
      });
      expect(started.status).toBe(201);
    } finally {
      await first.stop();
    }

    const database = openDatabase(dataDir);
    const storedSave = new SaveSlotsStore(database).findSave('number-game', 1);
    if (storedSave === null) {
      throw new Error('The started save did not survive the first server run');
    }
    const saveId = storedSave.saveId;
    insertResult(database, numberGameResult('Sam', 840, FIXED_PLAYED_AT));
    database.close();

    const second = await startBuiltServer({ dataDir });
    try {
      const listed = await fetch(`${second.baseUrl}/api/games/number-game/slots`);
      expect(listed.status).toBe(200);
      const listedBody = (await listed.json()) as {
        slots: { slotNumber: number; save: { saveId: string; playerId: string } | null }[];
      };
      expect(listedBody.slots).toHaveLength(10);
      expect(listedBody.slots[0]).toMatchObject({
        slotNumber: 1,
        save: { saveId, playerId: 'Sam' },
      });
      const scores = await fetch(`${second.baseUrl}/api/games/number-game/high-scores`);
      expect(scores.status).toBe(200);
      expect(await scores.json()).toMatchObject({
        highScores: [{ playerId: 'Sam', score: 840, category: 'normal' }],
      });
    } finally {
      await second.stop();
    }
  }, 30_000);
});
