import { Type, type Static } from 'typebox';
import { summaryDetailsSchema } from './game-summary-schemas.js';

export const gameResultSchema = Type.Object({
  /** Everyone on the result in the order they joined. A saved game result has exactly one. */
  playerIds: Type.Array(Type.String(), { minItems: 1 }),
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

// Phase 6 stubs for the M2 high score query contract. Phase 7 replaces them with the category
// filter and the 1 to 100 limit, so the contract tests fail until that behavior exists.
export const highScoresQuerySchema = Type.Object({});

// Phase 6 stub for the M2 personal best route parameters. Phase 7 checks the player ID here.
export const personalBestsParamsSchema = Type.Object({});
