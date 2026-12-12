import { describe, expect, it } from 'vitest';
import { SaveSlotsStore } from '../../../apps/server/src/database/save-slots-store.js';
import { DIFFICULTY_PRESETS, type DifficultyId } from '@local/colour-game';
import { startInMemoryServer } from '../../helpers/server.js';
import { DEVICE_A, DEVICE_B, OLD_PLAYED_AT } from '../../helpers/m2.js';
import {
  COLOUR_SAVE_ID,
  OTHER_COLOUR_SAVE_ID,
  colourGameState,
  insertColourSave,
} from '../../helpers/m9.js';

async function startServerWithPlayers(saveSlotsPerGame = 3) {
  const server = await startInMemoryServer({ saveSlotsPerGame });
  for (const playerId of ['Sam', 'Alex']) {
    const created = await server.app.inject({
      method: 'POST',
      url: '/api/players',
      body: { playerId },
    });
    expect(created.statusCode).toBe(201);
  }
  return server;
}

function startUrl(slotNumber: number): string {
  return `/api/games/colour-game/slots/${String(slotNumber)}`;
}

function saveUrl(slotNumber: number, saveId: string): string {
  return `${startUrl(slotNumber)}/saves/${saveId}`;
}

interface StartedColourSave {
  readonly saveId: string;
  readonly slotNumber: number;
  readonly playerId: string;
  readonly lastPlayedAt: string;
  readonly moveCount: number;
  readonly state: {
    readonly cells: readonly string[];
    readonly score: number;
    readonly tilesLeft: number;
    readonly difficulty: string;
    readonly randomState: number;
  };
}

describe('routes/save-slot-routes Colour Game', () => {
  it('routes_save-slot-routes_starts_a_colour_game_on_every_preset_with_this_device_as_holder', async () => {
    const server = await startServerWithPlayers(3);
    try {
      const difficulties: readonly DifficultyId[] = ['easy', 'normal', 'hard'];
      for (const [index, difficulty] of difficulties.entries()) {
        const slotNumber = index + 1;
        const started = await server.app.inject({
          method: 'POST',
          url: startUrl(slotNumber),
          headers: DEVICE_A,
          body: { playerId: 'Sam', options: { difficulty } },
        });
        expect(started.statusCode).toBe(201);
        const body = started.json<StartedColourSave>();
        expect(body).toMatchObject({
          slotNumber,
          playerId: 'Sam',
          moveCount: 0,
          state: { score: 0, tilesLeft: 100, difficulty },
        });
        expect(body.state.cells).toHaveLength(100);
        for (const cell of body.state.cells) {
          expect(DIFFICULTY_PRESETS[difficulty].colours).toContain(cell);
        }
        expect(
          new SaveSlotsStore(server.database).findSave('colour-game', slotNumber)?.lockedDeviceId,
        ).toBe(DEVICE_A['x-device-id']);
      }
    } finally {
      await server.close();
    }
  });

  it('routes_save-slot-routes_lists_opens_on_another_device_and_deletes_only_the_colour_save', async () => {
    const server = await startServerWithPlayers(3);
    try {
      const samState = colourGameState({ score: 1450, difficulty: 'normal' });
      insertColourSave(server.database, {
        slotNumber: 1,
        playerId: 'Sam',
        state: samState,
        saveId: COLOUR_SAVE_ID,
        lastPlayedAt: OLD_PLAYED_AT,
        lockedDeviceId: DEVICE_A['x-device-id'],
      });
      insertColourSave(server.database, {
        slotNumber: 2,
        playerId: 'Alex',
        state: colourGameState({ score: 220, difficulty: 'easy' }),
        saveId: OTHER_COLOUR_SAVE_ID,
      });

      const listed = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/slots',
      });
      expect(listed.statusCode).toBe(200);
      const slots = listed.json<{
        readonly slots: readonly {
          readonly slotNumber: number;
          readonly save: {
            readonly saveId: string;
            readonly playerId: string;
            readonly lastPlayedAt: string;
            readonly summary: {
              readonly score: number;
              readonly category: string;
              readonly details: { readonly tilesLeft: number };
            };
          } | null;
        }[];
      }>().slots;
      expect(slots).toHaveLength(3);
      expect(slots[0]).toMatchObject({
        slotNumber: 1,
        save: {
          saveId: COLOUR_SAVE_ID,
          playerId: 'Sam',
          lastPlayedAt: OLD_PLAYED_AT,
          summary: {
            score: 1450,
            category: 'normal',
            details: { tilesLeft: 100 },
          },
        },
      });
      expect(slots[1]).toMatchObject({
        slotNumber: 2,
        save: { saveId: OTHER_COLOUR_SAVE_ID, playerId: 'Alex' },
      });
      expect(slots[2]).toEqual({ slotNumber: 3, save: null });

      const opened = await server.app.inject({
        method: 'POST',
        url: `${saveUrl(1, COLOUR_SAVE_ID)}/open`,
        headers: DEVICE_B,
      });
      expect(opened.statusCode).toBe(200);
      expect(opened.json()).toMatchObject({
        saveId: COLOUR_SAVE_ID,
        slotNumber: 1,
        playerId: 'Sam',
        lastPlayedAt: OLD_PLAYED_AT,
        moveCount: 0,
        state: samState,
      });
      expect(new SaveSlotsStore(server.database).findSave('colour-game', 1)?.lockedDeviceId).toBe(
        DEVICE_B['x-device-id'],
      );

      const deleted = await server.app.inject({
        method: 'DELETE',
        url: saveUrl(1, COLOUR_SAVE_ID),
      });
      expect(deleted.statusCode).toBe(204);
      const after = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/slots',
      });
      expect(after.json<{ readonly slots: readonly unknown[] }>().slots).toMatchObject([
        { slotNumber: 1, save: null },
        {
          slotNumber: 2,
          save: { saveId: OTHER_COLOUR_SAVE_ID, playerId: 'Alex' },
        },
        { slotNumber: 3, save: null },
      ]);
    } finally {
      await server.close();
    }
  });
});
