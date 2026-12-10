import {
  highScoresQuerySchema,
  highScoresResponseSchema,
  personalBestsParamsSchema,
  personalBestsResponseSchema,
  type GameResult,
} from '@local/game-server-api';
import type { HighScoresStore, StoredGameResult } from '../database/high-scores-store.js';
import type { PlayersStore } from '../database/players-store.js';
import type { GameRegistry, RegisteredGame } from '../games/game-registry.js';
import { BrokenStoredValueError } from '../games/read-stored-json.js';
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

/** Reads the readable results in order, leaving out any whose stored details cannot be read. */
function describeReadableResults(
  game: RegisteredGame,
  storedResults: readonly StoredGameResult[],
): GameResult[] {
  const readable: GameResult[] = [];
  for (const result of storedResults) {
    try {
      readable.push(describeResult(game, result));
    } catch (error) {
      if (!(error instanceof BrokenStoredValueError)) {
        throw error;
      }
    }
  }
  return readable;
}

/** Streams readable results in order and stops at the limit, leaving later stored rows unread. */
function describeBoundedResults(
  game: RegisteredGame,
  storedResults: IterableIterator<StoredGameResult>,
  limit: number,
): GameResult[] {
  const readable: GameResult[] = [];
  for (const result of storedResults) {
    try {
      readable.push(describeResult(game, result));
    } catch (error) {
      if (!(error instanceof BrokenStoredValueError)) {
        throw error;
      }
      continue;
    }
    if (readable.length >= limit) {
      break;
    }
  }
  return readable;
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

/** Keeps the best readable result in each category, in the game's own category order. */
function bestPerCategory(game: RegisteredGame, results: readonly GameResult[]): GameResult[] {
  const bestByCategory = new Map<string, GameResult>();
  for (const result of results) {
    if (!bestByCategory.has(result.category)) {
      bestByCategory.set(result.category, result);
    }
  }
  return game.categories.flatMap((category) => {
    const result = bestByCategory.get(category);
    return result === undefined ? [] : [result];
  });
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
        querystring: highScoresQuerySchema,
        response: { 200: highScoresResponseSchema },
      },
    },
    (request) => {
      const game = games.getSavedGame(request.params.gameId);
      const { category } = request.query;
      if (category !== undefined) {
        checkCategory(game, category);
      }
      const limit = request.query.limit ?? DEFAULT_HIGH_SCORE_LIMIT;
      const storedResults = highScores.iterateTopResults(game.id, category ?? null);
      return { highScores: describeBoundedResults(game, storedResults, limit) };
    },
  );

  app.get(
    '/api/games/:gameId/personal-bests/:playerId',
    {
      schema: {
        params: personalBestsParamsSchema,
        response: { 200: personalBestsResponseSchema },
      },
    },
    (request) => {
      const game = games.getSavedGame(request.params.gameId);
      const playerId = requirePlayerId(players, request.params.playerId);
      const storedResults = highScores.listPlayerResults(game.id, playerId);
      const readableResults = describeReadableResults(game, storedResults);
      return { personalBests: bestPerCategory(game, readableResults) };
    },
  );
}
