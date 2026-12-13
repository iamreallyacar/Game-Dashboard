import { Type, type Static } from 'typebox';
import { summaryDetailsSchema } from './game-summary-schemas.js';
import { playerIdSchema } from './player-schemas.js';

export const gameResultSchema = Type.Object({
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

export const highScoresQuerySchema = Type.Object({
  category: Type.Optional(Type.String()),
  limit: Type.Optional(Type.Integer({ minimum: 1, maximum: 100 })),
});

export const personalBestsParamsSchema = Type.Object({
  gameId: Type.String(),
  playerId: playerIdSchema,
});
