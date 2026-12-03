import { describe, expect, it } from 'vitest';
import { startInMemoryServer } from '../helpers/server.js';
import { DEVICE_A } from '../helpers/m2.js';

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
});
