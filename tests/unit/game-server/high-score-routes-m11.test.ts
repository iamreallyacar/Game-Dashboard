import { describe, expect, it } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import { HighScoresStore } from '../../../apps/server/src/database/high-scores-store.js';
import { startInMemoryServer } from '../../helpers/server.js';
import { DEVICE_A } from '../../helpers/m2.js';
import { insertColourSave } from '../../helpers/m9.js';
import { colourStateFromRows } from '../../helpers/m10.js';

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

/** Writes one Colour Game result through the real high score store. */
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

describe('routes/high-score-routes Colour Game M11', () => {
  it('routes_high-score-routes_lists_colour_results_best_first_with_earlier_finish_first_and_filters_each_preset', async () => {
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
      ]);

      for (const category of ['easy', 'normal', 'hard'] as const) {
        const filtered = await server.app.inject({
          method: 'GET',
          url: `/api/games/colour-game/high-scores?category=${category}`,
        });
        expect(filtered.statusCode).toBe(200);
        expect(
          filtered
            .json<{ highScores: { category: string }[] }>()
            .highScores.every((result) => result.category === category),
        ).toBe(true);
      }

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

  it('routes_high-score-routes_omits_unreadable_colour_results_before_the_limit_while_readable_results_keep_their_order', async () => {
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
      expect(limited.statusCode).toBe(200);
      expect(
        limited
          .json<{ highScores: { score: number }[] }>()
          .highScores.map((result) => result.score),
      ).toEqual([300, 200]);

      const full = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/high-scores?limit=100',
      });
      expect(
        full.json<{ highScores: { score: number }[] }>().highScores.map((result) => result.score),
      ).toEqual([300, 200, 100]);
    } finally {
      await server.close();
    }
  });

  it('routes_high-score-routes_returns_a_finished_colour_game_in_its_preset_and_as_sams_personal_best_sorted_easy_normal_hard', async () => {
    const server = await startServerWithPlayers();
    try {
      insertColourResult(server.database, {
        playerId: 'Sam',
        score: 100,
        category: 'easy',
        tilesLeft: 37,
        finishedAt: '2026-01-01T00:00:00.000Z',
      });
      insertColourResult(server.database, {
        playerId: 'Sam',
        score: 50,
        category: 'hard',
        tilesLeft: 0,
        finishedAt: '2026-01-02T00:00:00.000Z',
      });
      const saveId = insertColourSave(server.database, {
        slotNumber: 1,
        playerId: 'Sam',
        state: colourStateFromRows(FOUR_LEFT_ROWS, { score: 490 }),
        saveId: 'a23e4567-e89b-12d3-a456-426614174000',
        lockedDeviceId: DEVICE_A['x-device-id'],
      });

      const moved = await server.app.inject({
        method: 'POST',
        url: `/api/games/colour-game/slots/1/saves/${saveId}/moves`,
        headers: DEVICE_A,
        body: { move: { type: 'pop', index: 4 }, moveNumber: 0 },
      });
      expect(moved.statusCode).toBe(200);
      expect(moved.json()).toMatchObject({
        gameOver: true,
        result: { score: 1100, category: 'normal', details: { tilesLeft: 4 } },
      });

      const normal = await server.app.inject({
        method: 'GET',
        url: '/api/games/colour-game/high-scores?category=normal',
      });
      expect(normal.json()).toMatchObject({
        highScores: [
          {
            playerId: 'Sam',
            score: 1100,
            category: 'normal',
            details: { tilesLeft: 4 },
          },
        ],
      });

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
        ['easy', 100],
        ['normal', 1100],
        ['hard', 50],
      ]);
    } finally {
      await server.close();
    }
  });
});
