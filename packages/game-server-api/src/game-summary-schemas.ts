import { Type, type Static } from 'typebox';

export const summaryDetailsSchema = Type.Record(
  Type.String(),
  Type.Union([Type.String(), Type.Number()]),
);

export const gameSummarySchema = Type.Object({
  score: Type.Number(),
  category: Type.String(),
  details: summaryDetailsSchema,
});

export type SummaryDetails = Static<typeof summaryDetailsSchema>;
export type GameSummary = Static<typeof gameSummarySchema>;
