import { Type, type Static } from 'typebox';

export const apiErrorBodySchema = Type.Object({
  error: Type.String(),
  message: Type.String(),
  reason: Type.Optional(Type.String()),
});

export type ApiErrorBody = Static<typeof apiErrorBodySchema>;
