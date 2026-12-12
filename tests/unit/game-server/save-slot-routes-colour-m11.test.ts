import { describe, expect, it } from 'vitest';
import { SaveSlotsStore } from '../../../apps/server/src/database/save-slots-store.js';
import { startInMemoryServer } from '../../helpers/server.js';
import { DEVICE_A, DEVICE_B } from '../../helpers/m2.js';
import { insertColourSave } from '../../helpers/m9.js';
import { colourStateFromRows } from '../../helpers/m10.js';

const POPPED_ROWS: readonly string[] = [
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'B..YRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
  'RBGYRBGYRB',
  'GYGBGYRBGY',
];

describe('routes/save-slot-routes Colour Game M11', () => {
  it('routes_save-slot-routes_lists_a_broken_colour_save_beside_readable_summaries_and_deletes_only_it', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      for (const playerId of ['Sam', 'Ana', 'Lee']) {
        await server.app.inject({ method: 'POST', url: '/api/players', body: { playerId } });
      }
      insertColourSave(server.database, {
        slotNumber: 1,
        playerId: 'Sam',
        state: colourStateFromRows(POPPED_ROWS, { score: 10 }),
        saveId: 'b23e4567-e89b-12d3-a456-426614174000',
      });
      const brokenSaveId = insertColourSave(server.database, {
        slotNumber: 2,
        playerId: 'Ana',
        saveId: 'c23e4567-e89b-12d3-a456-426614174000',
      });
      insertColourSave(server.database, {
        slotNumber: 3,
        playerId: 'Lee',
        saveId: 'd23e4567-e89b-12d3-a456-426614174000',
      });
      server.database
        .prepare('UPDATE save_slots SET state_json = ? WHERE save_id = ?')
        .run('{"unknownField":true}', brokenSaveId);

      const listed = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/slots',
      });
      expect(listed.statusCode).toBe(200);
      const slots = listed.json<{ slots: { save: unknown }[] }>().slots;
      expect(slots[0]?.save).toMatchObject({
        playerId: 'Sam',
        summary: { score: 10, category: 'normal', details: { tilesLeft: 98 } },
      });
      const broken = slots[1]?.save as {
        saveId: string;
        playerId: string;
        lastPlayedAt: string;
        broken: true;
      };
      expect(broken).toMatchObject({ saveId: brokenSaveId, playerId: 'Ana', broken: true });
      expect(typeof broken.lastPlayedAt).toBe('string');
      expect(slots[2]?.save).toMatchObject({
        playerId: 'Lee',
        summary: { score: 0, category: 'normal', details: { tilesLeft: 100 } },
      });

      const deleted = await server.app.inject({
        method: 'DELETE',
        url: `/api/games/colour-game/slots/2/saves/${brokenSaveId}`,
      });
      expect(deleted.statusCode).toBe(204);
      const store = new SaveSlotsStore(server.database);
      expect(store.findSave('colour-game', 2)).toBeNull();
      expect(store.findSave('colour-game', 1)?.saveId).toBe('b23e4567-e89b-12d3-a456-426614174000');
      expect(store.findSave('colour-game', 3)?.saveId).toBe('d23e4567-e89b-12d3-a456-426614174000');
    } finally {
      await server.close();
    }
  });

  it('routes_save-slot-routes_opening_a_broken_colour_save_returns_broken_save_without_moving_the_lock', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      await server.app.inject({ method: 'POST', url: '/api/players', body: { playerId: 'Sam' } });
      const saveId = insertColourSave(server.database, {
        slotNumber: 1,
        playerId: 'Sam',
        saveId: 'e23e4567-e89b-12d3-a456-426614174000',
        lockedDeviceId: DEVICE_A['x-device-id'],
      });
      server.database
        .prepare('UPDATE save_slots SET state_json = ? WHERE save_id = ?')
        .run('{"unknownField":true}', saveId);

      const opened = await server.app.inject({
        method: 'POST',
        url: `/api/games/colour-game/slots/1/saves/${saveId}/open`,
        headers: DEVICE_B,
      });
      expect(opened.statusCode).toBe(500);
      expect(opened.json()).toMatchObject({ error: 'broken-save' });
      expect(new SaveSlotsStore(server.database).findSave('colour-game', 1)?.lockedDeviceId).toBe(
        DEVICE_A['x-device-id'],
      );
    } finally {
      await server.close();
    }
  });

  it('routes_save-slot-routes_reopening_a_popped_colour_save_on_another_device_keeps_its_values_and_moves_the_lock', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      await server.app.inject({ method: 'POST', url: '/api/players', body: { playerId: 'Sam' } });
      const state = colourStateFromRows(POPPED_ROWS, { score: 10 });
      const saveId = insertColourSave(server.database, {
        slotNumber: 1,
        playerId: 'Sam',
        state,
        saveId: 'f23e4567-e89b-12d3-a456-426614174000',
        lockedDeviceId: DEVICE_A['x-device-id'],
      });

      const opened = await server.app.inject({
        method: 'POST',
        url: `/api/games/colour-game/slots/1/saves/${saveId}/open`,
        headers: DEVICE_B,
      });
      expect(opened.statusCode).toBe(200);
      expect(opened.json()).toMatchObject({
        playerId: 'Sam',
        state: {
          cells: state.cells,
          score: 10,
          tilesLeft: 98,
          difficulty: 'normal',
        },
      });
      expect(new SaveSlotsStore(server.database).findSave('colour-game', 1)?.lockedDeviceId).toBe(
        DEVICE_B['x-device-id'],
      );
    } finally {
      await server.close();
    }
  });
});
