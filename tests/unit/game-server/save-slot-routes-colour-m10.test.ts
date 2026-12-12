import { describe, expect, it } from 'vitest';
import { SaveSlotsStore } from '../../../apps/server/src/database/save-slots-store.js';
import { startInMemoryServer } from '../../helpers/server.js';
import { DEVICE_A, DEVICE_B } from '../../helpers/m2.js';
import { COLOUR_SAVE_ID, insertColourSave } from '../../helpers/m9.js';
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

describe('routes/save-slot-routes Colour Game popped saves', () => {
  it('routes_save-slot-routes_reopening_a_colour_save_after_a_pop_returns_the_fallen_board_score_tiles_left_and_difficulty', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      await server.app.inject({ method: 'POST', url: '/api/players', body: { playerId: 'Sam' } });
      insertColourSave(server.database, {
        slotNumber: 1,
        playerId: 'Sam',
        state: colourStateFromRows(POPPED_ROWS, { score: 10 }),
        saveId: COLOUR_SAVE_ID,
        lockedDeviceId: DEVICE_A['x-device-id'],
      });

      const opened = await server.app.inject({
        method: 'POST',
        url: `/api/games/colour-game/slots/1/saves/${COLOUR_SAVE_ID}/open`,
        headers: DEVICE_B,
      });
      expect(opened.statusCode).toBe(200);
      expect(opened.json()).toMatchObject({
        saveId: COLOUR_SAVE_ID,
        slotNumber: 1,
        playerId: 'Sam',
        moveCount: 0,
        state: {
          cells: colourStateFromRows(POPPED_ROWS, { score: 10 }).cells,
          score: 10,
          tilesLeft: 98,
          difficulty: 'normal',
          randomState: 12345,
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
