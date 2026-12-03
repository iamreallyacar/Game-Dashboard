import { describe, expect, it } from 'vitest';
import { parseRoute } from '../../apps/web/src/routing/routes.js';
import { SaveSlotsStore } from '../../apps/server/src/database/save-slots-store.js';
import { makeWebAppDir, startHttpServer, startInMemoryServer } from '../helpers/server.js';
import { DEVICE_A, DEVICE_B, NUMBER_SAVE_ID, insertSave, numberGameState } from '../helpers/m2.js';

function saveUrl(slotNumber: number, saveId: string): string {
  return `/api/games/number-game/slots/${String(slotNumber)}/saves/${saveId}`;
}

async function startServerWithPlayers() {
  const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
  for (const playerId of ['Sam', 'Ana']) {
    await server.app.inject({ method: 'POST', url: '/api/players', body: { playerId } });
  }
  return server;
}

describe('SYS-7 Delete saves and follow old links safely', () => {
  it('SYS_7_deletes_only_its_own_slot', async () => {
    const server = await startServerWithPlayers();
    try {
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state: numberGameState(),
        saveId: NUMBER_SAVE_ID,
      });
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 2,
        playerId: 'Ana',
        state: numberGameState(),
        saveId: '123e4567-e89b-12d3-a456-426614174002',
      });
      const deleted = await server.app.inject({
        method: 'DELETE',
        url: saveUrl(1, NUMBER_SAVE_ID),
      });
      expect(deleted.statusCode).toBe(204);
      expect(new SaveSlotsStore(server.database).findSave('number-game', 1)).toBeNull();
      expect(new SaveSlotsStore(server.database).findSave('number-game', 2)).toMatchObject({
        playerId: 'Ana',
      });
    } finally {
      await server.close();
    }
  });

  it('SYS_7_does_not_delete_a_newer_game_with_an_old_save_id', async () => {
    const server = await startServerWithPlayers();
    try {
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state: numberGameState(),
        saveId: NUMBER_SAVE_ID,
      });
      await server.app.inject({ method: 'DELETE', url: saveUrl(1, NUMBER_SAVE_ID) });
      const newerSaveId = '123e4567-e89b-12d3-a456-426614174003';
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Ana',
        state: numberGameState(),
        saveId: newerSaveId,
      });
      const stale = await server.app.inject({ method: 'DELETE', url: saveUrl(1, NUMBER_SAVE_ID) });
      expect(stale.statusCode).toBe(410);
      expect(stale.json()).toMatchObject({ error: 'save-gone' });
      expect(new SaveSlotsStore(server.database).findSave('number-game', 1)?.saveId).toBe(
        newerSaveId,
      );
    } finally {
      await server.close();
    }
  });

  it('SYS_7_opens_no_game_and_moves_no_lock_for_an_old_or_slot_only_link', async () => {
    const server = await startServerWithPlayers();
    try {
      insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state: numberGameState(),
        saveId: NUMBER_SAVE_ID,
        lockedDeviceId: DEVICE_A['x-device-id'],
      });
      const staleOpen = await server.app.inject({
        method: 'POST',
        url: `${saveUrl(1, '123e4567-e89b-12d3-a456-426614174099')}/open`,
        headers: DEVICE_B,
      });
      expect(staleOpen.statusCode).toBe(410);
      const staleMove = await server.app.inject({
        method: 'POST',
        url: `${saveUrl(1, '123e4567-e89b-12d3-a456-426614174099')}/moves`,
        headers: DEVICE_B,
        body: { move: { type: 'hint' }, moveNumber: 0 },
      });
      expect(staleMove.statusCode).toBe(410);
      expect(new SaveSlotsStore(server.database).findSave('number-game', 1)?.lockedDeviceId).toBe(
        DEVICE_A['x-device-id'],
      );
      expect(parseRoute('/games/number-game/slots/1')).toEqual({
        page: 'outdated-play-link',
        gameId: 'number-game',
      });
    } finally {
      await server.close();
    }
  });
});

describe('SYS-25 Browser pages and routes', () => {
  it('SYS_25_serves_a_play_deep_link_and_keeps_unknown_api_paths_as_json_errors', async () => {
    const server = await startHttpServer({ webAppDir: makeWebAppDir(), saveSlotsPerGame: 3 });
    try {
      const page = await fetch(
        `${server.baseUrl}/games/number-game/slots/2/saves/123e4567-e89b-12d3-a456-426614174000`,
      );
      expect(page.status).toBe(200);
      expect(await page.text()).toContain('Game Dashboard');
      const unknownApi = await fetch(`${server.baseUrl}/api/unknown`);
      expect(unknownApi.status).toBe(404);
      expect(await unknownApi.json()).toMatchObject({ error: 'not-found' });
    } finally {
      await server.close();
    }
  });

  it('SYS_25_parses_play_and_outdated_paths_and_rejects_bad_save_ids', () => {
    const saveId = '123e4567-e89b-12d3-a456-426614174000';
    expect(parseRoute(`/games/number-game/slots/2/saves/${saveId}`)).toEqual({
      page: 'play',
      gameId: 'number-game',
      slotNumber: 2,
      saveId,
    });
    expect(parseRoute('/games/number-game/slots/2')).toEqual({
      page: 'outdated-play-link',
      gameId: 'number-game',
    });
    for (const path of [
      '/games/number-game/slots/0/saves/' + saveId,
      '/games/number-game/slots/2/saves/' + saveId.toUpperCase(),
      '/unknown/path',
    ]) {
      expect(parseRoute(path), path).toEqual({ page: 'not-found' });
    }
  });
});
