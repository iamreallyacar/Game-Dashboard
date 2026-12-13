import { parseSummaryDetails } from '@local/number-game';
import type { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { HighScoresStore } from '../../../apps/server/src/database/high-scores-store.js';
import {
  BrokenStoredValueError,
  readStoredSummaryDetails,
} from '../../../apps/server/src/games/stored-format.js';
import { HttpError } from '../../../apps/server/src/http-error.js';
import {
  DEVICE_A,
  colourStateFromRows,
  insertColourSave,
  insertResult,
  insertSave,
  numberGameResult,
  numberGameState,
} from '../../helpers/game-fixtures.js';
import { makeWebAppDir, startInMemoryServer } from '../../helpers/server.js';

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
    const created = await server.app.inject({
      method: 'POST',
      url: '/api/players',
      body: { playerId },
    });
    expect(created.statusCode).toBe(201);
  }
  return server;
}

describe('routes/high-score-routes', () => {
  it('routes_high-score-routes_lists_best_first_with_earlier_finish_first_on_a_tie_and_filters_category', async () => {
    const server = await startServerWithPlayers();
    try {
      insertResult(server.database, {
        ...numberGameResult('Sam', 30, '2026-01-01T00:00:00.000Z'),
      });
      insertResult(server.database, {
        ...numberGameResult('Ana', 30, '2026-01-02T00:00:00.000Z'),
      });
      insertResult(server.database, {
        ...numberGameResult('Lee', 50, '2026-01-03T00:00:00.000Z'),
        category: 'hard',
        details: { stage: 6, difficulty: 'hard' },
      });

      const all = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/high-scores',
      });
      expect(all.statusCode).toBe(200);
      expect(
        all
          .json<{ highScores: { playerId: string; score: number }[] }>()
          .highScores.map((result) => [result.playerId, result.score]),
      ).toEqual([
        ['Lee', 50],
        ['Sam', 30],
        ['Ana', 30],
      ]);

      const hard = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/high-scores?category=hard',
      });
      expect(hard.json<{ highScores: unknown[] }>().highScores).toHaveLength(1);
    } finally {
      await server.close();
    }
  });

  it('routes_high-score-routes_omits_unreadable_results_before_the_limit', async () => {
    const server = await startServerWithPlayers();
    try {
      insertResult(server.database, numberGameResult('Sam', 30, '2026-01-01T00:00:00.000Z'));
      insertResult(server.database, numberGameResult('Ana', 20, '2026-01-02T00:00:00.000Z'));
      insertResult(server.database, numberGameResult('Lee', 10, '2026-01-03T00:00:00.000Z'));
      new HighScoresStore(server.database).insertResult({
        gameId: 'number-game',
        playerIds: ['Sam'],
        score: 25,
        category: 'normal',
        detailsJson: JSON.stringify({ stage: 'six', difficulty: 'normal' }),
        detailsVersion: 2,
        finishedAt: '2026-01-04T00:00:00.000Z',
      });

      const limited = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/high-scores?limit=2',
      });
      expect(limited.statusCode).toBe(200);
      expect(
        limited
          .json<{ highScores: { score: number }[] }>()
          .highScores.map((result) => result.score),
      ).toEqual([30, 20]);

      const filled = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/high-scores?limit=3',
      });
      expect(
        filled.json<{ highScores: { score: number }[] }>().highScores.map((result) => result.score),
      ).toEqual([30, 20, 10]);
    } finally {
      await server.close();
    }
  });

  it('routes_high-score-routes_names_the_first_stored_player_and_orders_personal_bests', async () => {
    const server = await startServerWithPlayers();
    try {
      new HighScoresStore(server.database).insertResult({
        gameId: 'number-game',
        playerIds: ['Sam', 'Ana'],
        score: 900,
        category: 'normal',
        detailsJson: JSON.stringify({ stage: 6, difficulty: 'normal' }),
        detailsVersion: 2,
        finishedAt: '2026-01-01T00:00:00.000Z',
      });
      insertResult(server.database, {
        ...numberGameResult('Sam', 10, '2026-01-02T00:00:00.000Z'),
        category: 'easy',
        details: { stage: 2, difficulty: 'easy' },
      });
      insertResult(server.database, {
        ...numberGameResult('Sam', 30, '2026-01-03T00:00:00.000Z'),
        category: 'hard',
        details: { stage: 8, difficulty: 'hard' },
      });
      new HighScoresStore(server.database).insertResult({
        gameId: 'number-game',
        playerIds: ['Sam'],
        score: 999,
        category: 'normal',
        detailsJson: JSON.stringify({ stage: 'six', difficulty: 'normal' }),
        detailsVersion: 2,
        finishedAt: '2026-01-04T00:00:00.000Z',
      });

      const top = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/high-scores?limit=1',
      });
      expect(top.json()).toEqual({
        highScores: [
          {
            playerId: 'Sam',
            score: 900,
            category: 'normal',
            details: { stage: 6, difficulty: 'normal' },
            finishedAt: '2026-01-01T00:00:00.000Z',
          },
        ],
      });

      const sam = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/personal-bests/Sam',
      });
      expect(
        sam
          .json<{ personalBests: { category: string; score: number; playerId: string }[] }>()
          .personalBests.map((result) => [result.category, result.score, result.playerId]),
      ).toEqual([
        ['easy', 10, 'Sam'],
        ['normal', 900, 'Sam'],
        ['hard', 30, 'Sam'],
      ]);

      const ana = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/personal-bests/Ana',
      });
      expect(ana.json()).toEqual({ personalBests: [] });
    } finally {
      await server.close();
    }
  });

  it('routes_high-score-routes_uses_the_default_limit_and_rejects_bad_queries', async () => {
    const server = await startServerWithPlayers();
    try {
      for (let index = 0; index < 25; index += 1) {
        insertResult(
          server.database,
          numberGameResult('Sam', index, `2026-01-01T00:00:${String(index).padStart(2, '0')}.000Z`),
        );
      }
      const defaulted = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/high-scores',
      });
      expect(defaulted.json<{ highScores: unknown[] }>().highScores).toHaveLength(20);

      for (const [url, status, error] of [
        ['/api/games/number-game/high-scores?category=extreme', 400, 'unknown-category'],
        ['/api/games/number-game/high-scores?limit=0', 400, 'invalid-request'],
        ['/api/games/number-game/personal-bests/Nobody', 404, 'unknown-player'],
      ] as const) {
        const response = await server.app.inject({ method: 'GET', url });
        expect(response.statusCode).toBe(status);
        expect(response.json()).toMatchObject({ error });
      }
    } finally {
      await server.close();
    }
  });

  it('routes_high-score-routes_omits_a_result_with_no_player_rows', async () => {
    const server = await startServerWithPlayers();
    try {
      insertResult(server.database, numberGameResult('Sam', 30, '2026-01-01T00:00:00.000Z'));
      insertResult(server.database, numberGameResult('Ana', 20, '2026-01-02T00:00:00.000Z'));
      server.database
        .prepare(
          'DELETE FROM high_score_players WHERE high_score_id = (SELECT high_score_id FROM high_scores WHERE score = 30)',
        )
        .run();
      const response = await server.app.inject({
        method: 'GET',
        url: '/api/games/number-game/high-scores',
      });
      expect(response.statusCode).toBe(200);
      expect(
        response
          .json<{ highScores: { score: number }[] }>()
          .highScores.map((result) => result.score),
      ).toEqual([20]);
    } finally {
      await server.close();
    }
  });
});

describe('routes/high-score-routes Colour Game', () => {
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

describe('games/read-stored-json', () => {
  it('games_read-stored-json_upgrades_readable_details_and_rejects_broken_ones', () => {
    const read = (detailsJson: string) =>
      readStoredSummaryDetails(
        { detailsJson, detailsVersion: 1 },
        [
          (stored) => {
            const fields = new Map(Object.entries(stored as Record<string, unknown>));
            fields.delete('width');
            return Object.fromEntries(fields);
          },
        ],
        parseSummaryDetails,
      );
    expect(read('{"width":10,"stage":6,"difficulty":"normal"}')).toEqual({
      stage: 6,
      difficulty: 'normal',
    });
    expect(() => read('{"width":10,"stage":"six"}')).toThrow(BrokenStoredValueError);
  });

  it('games_read-stored-json_reports_a_broken_state_as_broken_save', async () => {
    const server = await startServerWithPlayers();
    try {
      const saveId = insertSave(server.database, {
        gameId: 'number-game',
        slotNumber: 1,
        playerId: 'Sam',
        state: numberGameState(),
      });
      server.database
        .prepare('UPDATE save_slots SET state_json = ? WHERE save_id = ?')
        .run('{"unknownField":true}', saveId);
      const opened = await server.app.inject({
        method: 'POST',
        url: `/api/games/number-game/slots/1/saves/${saveId}/open`,
        headers: { 'x-device-id': 'device-aaaa' },
      });
      expect(opened.statusCode).toBe(500);
      expect(opened.json()).toMatchObject({ error: 'broken-save' });
      expect(new HttpError(500, 'broken-save', 'x').errorCode).toBe('broken-save');
    } finally {
      await server.close();
    }
  });
});

describe('app routes integration', () => {
  it('app_builds_health_players_save_slot_move_high_score_and_web_routes_without_auth', async () => {
    const server = await startInMemoryServer({
      saveSlotsPerGame: 3,
      webAppDir: makeWebAppDir(),
    });
    try {
      for (const url of [
        '/api/health',
        '/api/players',
        '/api/games/number-game/slots',
        '/api/games/number-game/high-scores',
        '/api/games/number-game/personal-bests/Sam',
      ]) {
        const response = await server.app.inject({ method: 'GET', url });
        if (url.includes('personal-bests')) {
          expect(response.statusCode).toBe(404);
        } else {
          expect(response.statusCode).toBe(200);
        }
      }

      await server.app.inject({
        method: 'POST',
        url: '/api/players',
        body: { playerId: 'Sam' },
      });
      const started = await server.app.inject({
        method: 'POST',
        url: '/api/games/number-game/slots/1',
        headers: DEVICE_A,
        body: { playerId: 'Sam', options: { difficulty: 'easy' } },
      });
      expect(started.statusCode).toBe(201);
      const saveId = started.json<{ saveId: string }>().saveId;
      const moved = await server.app.inject({
        method: 'POST',
        url: `/api/games/number-game/slots/1/saves/${saveId}/moves`,
        headers: DEVICE_A,
        body: { move: { type: 'hint' }, moveNumber: 0 },
      });
      expect(moved.statusCode).toBe(200);

      const page = await server.app.inject({ method: 'GET', url: '/games/number-game' });
      expect(page.statusCode).toBe(200);
      expect(page.body).toContain('Game Dashboard');
    } finally {
      await server.close();
    }
  });
});
