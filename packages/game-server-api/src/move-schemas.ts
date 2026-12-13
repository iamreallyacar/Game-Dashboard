import { Type, type Static } from 'typebox';
import { gameResultSchema } from './high-score-schemas.js';

export const moveRequestSchema = Type.Object(
  {
    move: Type.Unknown(),
    moveNumber: Type.Integer({ minimum: 0 }),
  },
  { additionalProperties: false },
);

export const moveResponseSchema = Type.Union([
  Type.Object({ gameOver: Type.Literal(false) }, { additionalProperties: false }),
  Type.Object(
    { gameOver: Type.Literal(true), result: gameResultSchema },
    { additionalProperties: false },
  ),
]);

export type MoveResponse = Static<typeof moveResponseSchema>;
