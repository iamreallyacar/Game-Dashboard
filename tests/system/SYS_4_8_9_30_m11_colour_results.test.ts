import { describe, expect, it } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import { HighScoresStore } from '../../apps/server/src/database/high-scores-store.js';
import { SaveSlotsStore } from '../../apps/server/src/database/save-slots-store.js';
import { startInMemoryServer } from '../helpers/server.js';
import { DEVICE_A, DEVICE_B } from '../helpers/m2.js';
import { insertColourSave } from '../helpers/m9.js';
import { colourStateFromRows } from '../helpers/m10.js';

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

const FOUR_LEFT_ROWS: readonly string[] = [
  'RBGYPP....',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
  '..........',
];

interface ColourResultOptions {
  readonly playerId: string;
  readonly score: number;
  readonly category: 'easy' | 'normal' | 'hard';
  readonly tilesLeft: number;
  readonly finishedAt: string;
  readonly detailsVersion?: number;
  readonly details?: Record<string, unknown>;
}

function insertColourResult(database: DatabaseSync, options: ColourResultOptions): void {
  new HighScoresStore(database).insertResult({
    gameId: 'colour-game',
    playerIds: [options.playerId],
    score: options.score,
    category: options.category,
    detailsJson: JSON.stringify(options.details ?? { tilesLeft: options.tilesLeft }),
    detailsVersion: options.detailsVersion ?? 1,
    finishedAt: options.finishedAt,
  });
}

async function startServerWithPlayers() {
  const server = await startInMemoryServer({ saveSlotsPerGame: 3 });
  for (const playerId of ['Sam', 'Ana', 'Lee']) {
    await server.app.inject({ method: 'POST', url: '/api/players', body: { playerId } });
  }
  return server;
}

describe('SYS-9 and SYS-30 Colour Game results', () => {
  it('SYS_9_SYS_30_orders_and_filters_colour_results_and_returns_each_players_best_per_preset', async () => {
    const server = await startServerWithPlayers();
    try {
      insertColourResult(server.database, {
        playerId: 'Sam',
        score: 900,
        category: 'easy',
        tilesLeft: 37,
        finishedAt: '2026-01-03T00:00:00.000Z',
      });
      insertColourResult(server.database, {
        playerId: 'Ana',
        score: 900,
        category: 'normal',
        tilesLeft: 4,
        finishedAt: '2026-01-02T00:00:00.000Z',
      });
      insertColourResult(server.database, {
        playerId: 'Lee',
        score: 1200,
        category: 'hard',
        tilesLeft: 0,
        finishedAt: '2026-01-04T00:00:00.000Z',
      });
      insertColourResult(server.database, {
        playerId: 'Sam',
        score: 50,
        category: 'hard',
        tilesLeft: 0,
        finishedAt: '2026-01-05T00:00:00.000Z',
      });

      const all = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/high-scores',
      });
      expect(all.statusCode).toBe(200);
      expect(
        all
          .json<{
            highScores: { playerId: string; score: number; details: { tilesLeft: number } }[];
          }>()
          .highScores.map((result) => [result.playerId, result.score, result.details.tilesLeft]),
      ).toEqual([
        ['Lee', 1200, 0],
        ['Ana', 900, 4],
        ['Sam', 900, 37],
        ['Sam', 50, 0],
      ]);

      const hard = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/high-scores?category=hard',
      });
      expect(
        hard
          .json<{ highScores: { score: number; category: string }[] }>()
          .highScores.map((result) => [result.category, result.score]),
      ).toEqual([
        ['hard', 1200],
        ['hard', 50],
      ]);

      const bests = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/personal-bests/Sam',
      });
      expect(bests.statusCode).toBe(200);
      expect(
        bests
          .json<{ personalBests: { category: string; score: number }[] }>()
          .personalBests.map((result) => [result.category, result.score]),
      ).toEqual([
        ['easy', 900],
        ['hard', 50],
      ]);

      const unknown = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/high-scores?category=standard',
      });
      expect(unknown.statusCode).toBe(400);
      expect(unknown.json()).toMatchObject({ error: 'unknown-category' });
    } finally {
      await server.close();
    }
  });
});

describe('SYS-8 Colour Game broken records', () => {
  it('SYS_8_omits_unreadable_colour_results_before_the_limit_and_keeps_readable_order', async () => {
    const server = await startServerWithPlayers();
    try {
      insertColourResult(server.database, {
        playerId: 'Sam',
        score: 300,
        category: 'normal',
        tilesLeft: 4,
        finishedAt: '2026-01-01T00:00:00.000Z',
      });
      insertColourResult(server.database, {
        playerId: 'Ana',
        score: 200,
        category: 'hard',
        tilesLeft: 0,
        finishedAt: '2026-01-02T00:00:00.000Z',
      });
      insertColourResult(server.database, {
        playerId: 'Lee',
        score: 100,
        category: 'easy',
        tilesLeft: 37,
        finishedAt: '2026-01-03T00:00:00.000Z',
      });
      insertColourResult(server.database, {
        playerId: 'Sam',
        score: 900,
        category: 'normal',
        tilesLeft: 9,
        finishedAt: '2026-01-04T00:00:00.000Z',
        details: { tilesLeft: 9, extra: true },
      });
      insertColourResult(server.database, {
        playerId: 'Ana',
        score: 800,
        category: 'hard',
        tilesLeft: 0,
        finishedAt: '2026-01-05T00:00:00.000Z',
        details: { tilesLeft: 'four' },
      });
      insertColourResult(server.database, {
        playerId: 'Lee',
        score: 700,
        category: 'easy',
        tilesLeft: 37,
        finishedAt: '2026-01-06T00:00:00.000Z',
        detailsVersion: 2,
      });

      const limited = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/high-scores?limit=2',
      });
      expect(
        limited
          .json<{ highScores: { score: number }[] }>()
          .highScores.map((result) => result.score),
      ).toEqual([300, 200]);

      const bests = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/personal-bests/Sam',
      });
      expect(
        bests
          .json<{ personalBests: { score: number; category: string }[] }>()
          .personalBests.map((result) => [result.category, result.score]),
      ).toEqual([['normal', 300]]);
    } finally {
      await server.close();
    }
  });

  it('SYS_8_lists_a_broken_colour_save_beside_readable_slots_and_refuses_open_and_move_without_moving_the_lock', async () => {
    const server = await startServerWithPlayers();
    try {
      insertColourSave(server.database, {
        slotNumber: 1,
        playerId: 'Sam',
        saveId: '123e4567-e89b-12d3-a456-426614174011',
      });
      const brokenSaveId = insertColourSave(server.database, {
        slotNumber: 2,
        playerId: 'Ana',
        saveId: '123e4567-e89b-12d3-a456-426614174012',
        lockedDeviceId: DEVICE_A['x-device-id'],
      });
      server.database
        .prepare('UPDATE save_slots SET state_json = ? WHERE save_id = ?')
        .run('{"unknownField":true}', brokenSaveId);

      const listed = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/slots',
      });
      const slots = listed.json<{ slots: { save: unknown }[] }>().slots;
      expect(slots[0]?.save).toMatchObject({
        playerId: 'Sam',
        summary: { category: 'normal', details: { tilesLeft: 100 } },
      });
      expect(slots[1]?.save).toMatchObject({
        saveId: brokenSaveId,
        playerId: 'Ana',
        broken: true,
      });

      const opened = await server.app.inject({
        method: 'POST',
        url: `/api/games/colour-game/slots/2/saves/${brokenSaveId}/open`,
        headers: DEVICE_B,
      });
      expect(opened.statusCode).toBe(500);
      expect(opened.json()).toMatchObject({ error: 'broken-save' });
      expect(new SaveSlotsStore(server.database).findSave('colour-game', 2)?.lockedDeviceId).toBe(
        DEVICE_A['x-device-id'],
      );

      const moved = await server.app.inject({
        method: 'POST',
        url: `/api/games/colour-game/slots/2/saves/${brokenSaveId}/moves`,
        headers: DEVICE_A,
        body: { move: { type: 'pop', index: 0 }, moveNumber: 0 },
      });
      expect(moved.statusCode).toBe(500);
      expect(moved.json()).toMatchObject({ error: 'broken-save' });
      expect(new SaveSlotsStore(server.database).findSave('colour-game', 2)?.moveCount).toBe(0);

      const deleted = await server.app.inject({
        method: 'DELETE',
        url: `/api/games/colour-game/slots/2/saves/${brokenSaveId}`,
      });
      expect(deleted.statusCode).toBe(204);
      expect(new SaveSlotsStore(server.database).findSave('colour-game', 1)).not.toBeNull();
      expect(new SaveSlotsStore(server.database).findSave('colour-game', 2)).toBeNull();
    } finally {
      await server.close();
    }
  });
});

describe('SYS-4 Colour Game reopened saves', () => {
  it('SYS_4_SYS_30_reopens_a_popped_colour_save_on_another_device_and_shows_a_finished_game_in_the_results', async () => {
    const server = await startServerWithPlayers();
    try {
      const poppedState = colourStateFromRows(POPPED_ROWS, { score: 10 });
      const poppedSaveId = insertColourSave(server.database, {
        slotNumber: 1,
        playerId: 'Sam',
        state: poppedState,
        saveId: '123e4567-e89b-12d3-a456-426614174021',
        lockedDeviceId: DEVICE_A['x-device-id'],
      });
      const opened = await server.app.inject({
        method: 'POST',
        url: `/api/games/colour-game/slots/1/saves/${poppedSaveId}/open`,
        headers: DEVICE_B,
      });
      expect(opened.statusCode).toBe(200);
      expect(opened.json()).toMatchObject({
        state: {
          cells: poppedState.cells,
          score: 10,
          tilesLeft: 98,
          difficulty: 'normal',
        },
      });
      expect(new SaveSlotsStore(server.database).findSave('colour-game', 1)?.lockedDeviceId).toBe(
        DEVICE_B['x-device-id'],
      );

      const endingSaveId = insertColourSave(server.database, {
        slotNumber: 2,
        playerId: 'Sam',
        state: colourStateFromRows(FOUR_LEFT_ROWS, { score: 490 }),
        saveId: '123e4567-e89b-12d3-a456-426614174022',
        lockedDeviceId: DEVICE_B['x-device-id'],
      });
      const moved = await server.app.inject({
        method: 'POST',
        url: `/api/games/colour-game/slots/2/saves/${endingSaveId}/moves`,
        headers: DEVICE_B,
        body: { move: { type: 'pop', index: 4 }, moveNumber: 0 },
      });
      expect(moved.statusCode).toBe(200);
      expect(moved.json()).toMatchObject({
        gameOver: true,
        result: { playerId: 'Sam', score: 1100, category: 'normal', details: { tilesLeft: 4 } },
      });

      const scores = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/high-scores?category=normal',
      });
      expect(scores.json()).toMatchObject({
        highScores: [
          { playerId: 'Sam', score: 1100, category: 'normal', details: { tilesLeft: 4 } },
        ],
      });
      const bests = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/personal-bests/Sam',
      });
      expect(
        bests
          .json<{ personalBests: { category: string; score: number }[] }>()
          .personalBests.map((result) => [result.category, result.score]),
      ).toEqual([['normal', 1100]]);
    } finally {
      await server.close();
    }
  });
});
