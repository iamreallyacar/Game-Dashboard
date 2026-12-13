import { chmodSync, rmSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../../apps/server/src/app.js';
import { openInMemoryDatabase } from '../../apps/server/src/database/open-database.js';
import { createGameRegistry } from '../../apps/server/src/games/create-game-registry.js';
import { DEVICE_A, insertSave, NUMBER_SAVE_ID, numberGameState } from '../helpers/game-fixtures.js';
import {
  makeTempFolder,
  makeWebAppDir,
  readShipped,
  reservePort,
  runBuiltServerUntilExit,
  startBuiltServer,
  startInMemoryServer,
} from '../helpers/server.js';

const tempFolders: string[] = [];

function trackTempFolder(): string {
  const folder = makeTempFolder('game-dashboard-config-');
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
    const server = await startBuiltServer({ dataDir: trackTempFolder(), port });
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
    const guide = readShipped('GUIDE.md');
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

  it('SYS_32_applies_the_configured_slot_count_to_both_game_slot_lists', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 2 });
    try {
      await server.app.inject({ method: 'POST', url: '/api/players', body: { playerId: 'Sam' } });
      for (const gameId of ['number-game', 'block-game']) {
        const listed = await server.app.inject({
          method: 'GET',
          url: `/api/games/${gameId}/slots`,
        });
        const slots = listed.json<{ slots: { slotNumber: number }[] }>().slots;
        expect(slots.map((slot) => slot.slotNumber)).toEqual([1, 2]);
        const above = await server.app.inject({
          method: 'POST',
          url: `/api/games/${gameId}/slots/3`,
          headers: DEVICE_A,
          body:
            gameId === 'number-game'
              ? { playerId: 'Sam', options: { difficulty: 'easy' } }
              : { playerId: 'Sam', options: {} },
        });
        expect(above.statusCode).toBe(404);
        expect(above.json()).toMatchObject({ error: 'unknown-slot' });
      }
    } finally {
      await server.close();
    }
  });

  it('SYS_32_hides_a_save_above_the_count_and_shows_it_when_the_count_is_raised', async () => {
    const database = openInMemoryDatabase();
    const games = createGameRegistry();
    const webAppDir = makeWebAppDir();
    const twoSlotApp = await buildApp({
      database,
      games,
      saveSlotsPerGame: 2,
      webAppDir,
      logRequests: false,
    });
    try {
      await twoSlotApp.inject({
        method: 'POST',
        url: '/api/players',
        body: { playerId: 'Sam' },
      });
      insertSave(database, {
        gameId: 'number-game',
        slotNumber: 3,
        playerId: 'Sam',
        state: numberGameState(),
        saveId: NUMBER_SAVE_ID,
      });
      const hidden = await twoSlotApp.inject({
        method: 'GET',
        url: '/api/games/number-game/slots',
      });
      expect(hidden.json<{ slots: unknown[] }>().slots).toHaveLength(2);
      expect(
        hidden.json<{ slots: { slotNumber: number }[] }>().slots.map((slot) => slot.slotNumber),
      ).toEqual([1, 2]);
    } finally {
      await twoSlotApp.close();
    }

    const fourSlotApp = await buildApp({
      database,
      games,
      saveSlotsPerGame: 4,
      webAppDir,
      logRequests: false,
    });
    try {
      const shown = await fourSlotApp.inject({
        method: 'GET',
        url: '/api/games/number-game/slots',
      });
      const slots = shown.json<{
        slots: { slotNumber: number; save: { saveId: string } | null }[];
      }>().slots;
      expect(slots.map((slot) => slot.slotNumber)).toEqual([1, 2, 3, 4]);
      expect(slots[2]?.save).toMatchObject({ saveId: NUMBER_SAVE_ID, playerId: 'Sam' });
    } finally {
      await fourSlotApp.close();
      database.close();
    }
  });
});
