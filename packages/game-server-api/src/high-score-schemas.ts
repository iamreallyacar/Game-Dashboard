import { Type, type Static } from 'typebox';
import { summaryDetailsSchema } from './game-summary-schemas.js';
import { playerIdSchema } from './player-schemas.js';

export const gameResultSchema = Type.Object({
  /** The one player a finished saved game names on its result. */
  playerId: Type.String(),
  score: Type.Number(),
  category: Type.String(),
  details: summaryDetailsSchema,
  finishedAt: Type.String(),
});

export const highScoresResponseSchema = Type.Object({ highScores: Type.Array(gameResultSchema) });

export const personalBestsResponseSchema = Type.Object({
  personalBests: Type.Array(gameResultSchema),
});

export type GameResult = Static<typeof gameResultSchema>;

/** The high score query, with an optional category filter and a limit of 1 to 100. */
export const highScoresQuerySchema = Type.Object({
  category: Type.Optional(Type.String()),
  limit: Type.Optional(Type.Integer({ minimum: 1, maximum: 100 })),
});

/** The personal best route parameters, including the shared player ID syntax. */
export const personalBestsParamsSchema = Type.Object({
  gameId: Type.String(),
  playerId: playerIdSchema,
});
