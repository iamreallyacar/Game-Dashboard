import { describe, expect, it } from 'vitest';
import { SaveSlotsStore } from '../../../apps/server/src/database/save-slots-store.js';
import { startInMemoryServer } from '../../helpers/server.js';
import { DEVICE_A } from '../../helpers/m2.js';
import { insertColourSave } from '../../helpers/m9.js';

describe('routes/move-routes Colour Game M11', () => {
  it('routes_move-routes_moving_a_broken_colour_save_returns_broken_save_and_leaves_the_save_unchanged', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      await server.app.inject({ method: 'POST', url: '/api/players', body: { playerId: 'Sam' } });
      const saveId = insertColourSave(server.database, {
        slotNumber: 1,
        playerId: 'Sam',
        saveId: '123e4567-e89b-12d3-a456-426614174099',
        lockedDeviceId: DEVICE_A['x-device-id'],
      });
      server.database
        .prepare('UPDATE save_slots SET state_json = ? WHERE save_id = ?')
        .run('{"unknownField":true}', saveId);
      const before = new SaveSlotsStore(server.database).findSave('colour-game', 1);

      const moved = await server.app.inject({
        method: 'POST',
        url: `/api/games/colour-game/slots/1/saves/${saveId}/moves`,
        headers: DEVICE_A,
        body: { move: { type: 'pop', index: 0 }, moveNumber: 0 },
      });
      expect(moved.statusCode).toBe(500);
      expect(moved.json()).toMatchObject({ error: 'broken-save' });

      const after = new SaveSlotsStore(server.database).findSave('colour-game', 1);
      expect(after).toEqual(before);
      expect(after?.stateJson).toBe('{"unknownField":true}');
      expect(after?.moveCount).toBe(0);
    } finally {
      await server.close();
    }
  });
});
