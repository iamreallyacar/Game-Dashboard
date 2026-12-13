import { Type, type Static } from 'typebox';

export const healthResponseSchema = Type.Object({
  status: Type.Literal('ok'),
});

export type HealthResponse = Static<typeof healthResponseSchema>;
