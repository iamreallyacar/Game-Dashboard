import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../../apps/server/src/database/open-database.js';
import { SaveSlotsStore } from '../../apps/server/src/database/save-slots-store.js';
import { insertResult } from '../helpers/m2.js';
import { startBuiltServer } from '../helpers/server.js';

const tempFolders: string[] = [];

function makeTempFolder(): string {
  const folder = mkdtempSync(join(tmpdir(), 'game-dashboard-m2-persistence-'));
  tempFolders.push(folder);
  return folder;
}

afterEach(() => {
  for (const folder of tempFolders.splice(0)) {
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

describe('SYS-33 Data directory and persistence for saves and high scores', () => {
  it('SYS_33_keeps_saves_and_high_scores_across_a_restart', async () => {
    const dataDir = join(makeTempFolder(), 'nested', 'data');
    const first = await startBuiltServer({ dataDir });
    try {
      await createPlayer(first.baseUrl);
      const started = await fetch(`${first.baseUrl}/api/games/number-game/slots/1`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-device-id': 'device-aaaa' },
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
    insertResult(database, {
      gameId: 'number-game',
      playerId: 'Sam',
      score: 840,
      category: 'normal',
      details: { stage: 6, difficulty: 'normal' },
      finishedAt: '2026-12-03T12:00:00.000Z',
    });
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
