import { describe, expect, it } from 'vitest';
import { buildApp } from '../../apps/server/src/app.js';
import { openInMemoryDatabase } from '../../apps/server/src/database/open-database.js';
import { createGameRegistry } from '../../apps/server/src/games/create-game-registry.js';
import { DEVICE_A, NUMBER_SAVE_ID, insertSave, numberGameState } from '../helpers/m2.js';
import { makeWebAppDir, startInMemoryServer } from '../helpers/server.js';

describe('SYS-32 Environment configuration for save slots', () => {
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
