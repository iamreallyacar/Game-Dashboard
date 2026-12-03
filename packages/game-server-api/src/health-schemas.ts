import { Type, type Static } from 'typebox';

/** The JSON body returned by GET /api/health. */
export const healthResponseSchema = Type.Object({
  status: Type.Literal('ok'),
});

export type HealthResponse = Static<typeof healthResponseSchema>;
