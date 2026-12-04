import {
  highScoresResponseSchema,
  personalBestsResponseSchema,
  playerIdSchema,
  type GameResult,
} from '@local/game-server-api';
import { Type } from 'typebox';
import type { HighScoresStore, StoredGameResult } from '../database/high-scores-store.js';
import type { PlayersStore } from '../database/players-store.js';
import type { GameRegistry, RegisteredGame } from '../games/game-registry.js';
import { HttpError } from '../http-error.js';
import { gameParamsSchema } from '../request-schemas.js';
import type { TypedFastify } from '../typed-fastify.js';
import { requirePlayerId } from './request-lookups.js';

export interface HighScoreRouteDependencies {
  readonly games: GameRegistry;
  readonly players: PlayersStore;
  readonly highScores: HighScoresStore;
}

const DEFAULT_HIGH_SCORE_LIMIT = 20;
const MAX_HIGH_SCORE_LIMIT = 100;

function describeResult(game: RegisteredGame, result: StoredGameResult): GameResult {
  const [playerId] = result.playerIds;
  if (playerId === undefined) {
    throw new Error('A stored result without a player cannot be shown');
  }
  return {
    playerId,
    score: result.score,
    category: result.category,
    details: game.readSummaryDetails(result),
    finishedAt: result.finishedAt,
  };
}

function checkCategory(game: RegisteredGame, category: string): void {
  if (!game.categories.includes(category)) {
    throw new HttpError(
      400,
      'unknown-category',
      `'${category}' is not a category of ${game.id}. Use one of ${game.categories.join(', ')}`,
    );
  }
}

export function registerHighScoreRoutes(
  app: TypedFastify,
  { games, players, highScores }: HighScoreRouteDependencies,
): void {
  app.get(
    '/api/games/:gameId/high-scores',
    {
      schema: {
        params: gameParamsSchema,
        querystring: Type.Object({
          category: Type.Optional(Type.String()),
          limit: Type.Integer({
            minimum: 1,
            maximum: MAX_HIGH_SCORE_LIMIT,
            default: DEFAULT_HIGH_SCORE_LIMIT,
          }),
        }),
        response: { 200: highScoresResponseSchema },
      },
    },
    (request) => {
      const game = games.getSavedGame(request.params.gameId);
      const { category, limit } = request.query;
      if (category !== undefined) {
        checkCategory(game, category);
      }
      const topResults = highScores.listTopResults(game.id, category ?? null, limit);
      return { highScores: topResults.map((result) => describeResult(game, result)) };
    },
  );

  app.get(
    '/api/games/:gameId/personal-bests/:playerId',
    {
      schema: {
        params: Type.Object({ gameId: Type.String(), playerId: playerIdSchema }),
        response: { 200: personalBestsResponseSchema },
      },
    },
    (request) => {
      const game = games.getSavedGame(request.params.gameId);
      const playerId = requirePlayerId(players, request.params.playerId);
      const personalBests = highScores
        .listPersonalBests(game.id, playerId)
        .sort(
          (first, second) =>
            game.categories.indexOf(first.category) - game.categories.indexOf(second.category),
        );
      return { personalBests: personalBests.map((result) => describeResult(game, result)) };
    },
  );
}
