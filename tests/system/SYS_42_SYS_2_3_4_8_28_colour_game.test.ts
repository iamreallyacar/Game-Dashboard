import { describe, expect, it } from 'vitest';
import { DIFFICULTY_PRESETS, type DifficultyId } from '@local/colour-game';
import { SaveSlotsStore } from '../../apps/server/src/database/save-slots-store.js';
import { startInMemoryServer, type InMemoryServer } from '../helpers/server.js';
import { DEVICE_A, DEVICE_B, OLD_PLAYED_AT } from '../helpers/m2.js';
import {
  COLOUR_SAVE_ID,
  OTHER_COLOUR_SAVE_ID,
  colourGameState,
  insertColourSave,
} from '../helpers/m9.js';

async function createPlayer(server: InMemoryServer, playerId: string): Promise<void> {
  const created = await server.app.inject({
    method: 'POST',
    url: '/api/players',
    body: { playerId },
  });
  expect(created.statusCode).toBe(201);
}

function startUrl(slotNumber: number): string {
  return `/api/games/colour-game/slots/${String(slotNumber)}`;
}

function saveUrl(slotNumber: number, saveId: string): string {
  return `${startUrl(slotNumber)}/saves/${saveId}`;
}

function hasSideTouchingGroup(cells: readonly string[], width: number): boolean {
  for (let index = 0; index < cells.length; index += 1) {
    const colour = cells[index];
    const row = Math.floor(index / width);
    const column = index % width;
    if (column + 1 < width && cells[index + 1] === colour) {
      return true;
    }
    if (row + 1 < width && cells[index + width] === colour) {
      return true;
    }
  }
  return false;
}

describe('SYS-42 Play the Colour Game board and choose a difficulty', () => {
  it('SYS_42_SYS_2_SYS_3_SYS_28_starts_each_preset_and_lists_player_score_tiles_left_and_difficulty', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      await createPlayer(server, 'Sam');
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
        const body = started.json<{
          readonly saveId: string;
          readonly slotNumber: number;
          readonly playerId: string;
          readonly moveCount: number;
          readonly state: {
            readonly cells: readonly string[];
            readonly score: number;
            readonly tilesLeft: number;
            readonly difficulty: string;
            readonly randomState: number;
          };
        }>();
        expect(body).toMatchObject({
          slotNumber,
          playerId: 'Sam',
          moveCount: 0,
          state: { score: 0, tilesLeft: 100, difficulty },
        });
        expect(body.state.cells).toHaveLength(100);
        expect(hasSideTouchingGroup(body.state.cells, 10)).toBe(true);
        for (const cell of body.state.cells) {
          expect(DIFFICULTY_PRESETS[difficulty].colours).toContain(cell);
        }
      }

      const listed = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/slots',
      });
      expect(listed.statusCode).toBe(200);
      const slots = listed.json<{
        readonly slots: readonly {
          readonly slotNumber: number;
          readonly save: {
            readonly playerId: string;
            readonly summary: {
              readonly score: number;
              readonly category: string;
              readonly details: { readonly tilesLeft: number };
            };
          } | null;
        }[];
      }>().slots;
      expect(slots).toHaveLength(3);
      for (const [index, difficulty] of difficulties.entries()) {
        expect(slots[index]).toMatchObject({
          slotNumber: index + 1,
          save: {
            playerId: 'Sam',
            summary: {
              score: 0,
              category: difficulty,
              details: { tilesLeft: 100 },
            },
          },
        });
      }

      const refused = await server.app.inject({
        method: 'POST',
        url: '/api/games/colour-game/slots/1',
        headers: DEVICE_A,
        body: { playerId: 'Sam', options: { difficulty: 'extreme' } },
      });
      expect(refused.statusCode).toBe(400);
      expect(refused.json()).toMatchObject({ error: 'invalid-options' });
    } finally {
      await server.close();
    }
  });
});

describe('SYS-4 Continue a saved game on any device', () => {
  it('SYS_4_SYS_8_SYS_28_opens_the_same_colour_save_on_another_device_and_deletes_only_it', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      await createPlayer(server, 'Sam');
      await createPlayer(server, 'Alex');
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

  it('SYS_8_SYS_28_lists_a_broken_colour_save_and_refuses_to_open_it', async () => {
    const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
    try {
      await createPlayer(server, 'Sam');
      const brokenSaveId = insertColourSave(server.database, {
        slotNumber: 2,
        playerId: 'Sam',
        saveId: COLOUR_SAVE_ID,
      });
      insertColourSave(server.database, {
        slotNumber: 1,
        playerId: 'Sam',
        state: colourGameState({ score: 1450 }),
        saveId: OTHER_COLOUR_SAVE_ID,
      });
      server.database
        .prepare('UPDATE save_slots SET state_json = ? WHERE save_id = ?')
        .run('{"unknownField":true}', brokenSaveId);

      const listed = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/slots',
      });
      expect(listed.statusCode).toBe(200);
      const slots = listed.json<{ readonly slots: readonly { readonly save: unknown }[] }>().slots;
      expect(slots[0]?.save).toMatchObject({
        saveId: OTHER_COLOUR_SAVE_ID,
        playerId: 'Sam',
        summary: { score: 1450, category: 'normal', details: { tilesLeft: 100 } },
      });
      expect(slots[1]?.save).toEqual({
        saveId: brokenSaveId,
        playerId: 'Sam',
        lastPlayedAt: OLD_PLAYED_AT,
        broken: true,
      });

      const openBroken = await server.app.inject({
        method: 'POST',
        url: `${saveUrl(2, brokenSaveId)}/open`,
        headers: DEVICE_B,
      });
      expect(openBroken.statusCode).toBe(500);
      expect(openBroken.json()).toMatchObject({ error: 'broken-save' });
      expect(new SaveSlotsStore(server.database).findSave('colour-game', 2)?.lockedDeviceId).toBe(
        DEVICE_A['x-device-id'],
      );

      const deleted = await server.app.inject({
        method: 'DELETE',
        url: saveUrl(2, brokenSaveId),
      });
      expect(deleted.statusCode).toBe(204);
      const after = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/slots',
      });
      expect(after.json<{ readonly slots: readonly unknown[] }>().slots).toMatchObject([
        { slotNumber: 1, save: { playerId: 'Sam' } },
        { slotNumber: 2, save: null },
        { slotNumber: 3, save: null },
      ]);
    } finally {
      await server.close();
    }
  });
});
