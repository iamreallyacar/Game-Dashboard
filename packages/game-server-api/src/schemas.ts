import { Type, type Static } from 'typebox';

const PLAYER_ID_PATTERN = '^[\\p{L}\\p{N}_.-]+( [\\p{L}\\p{N}_.-]+)*$';

export const healthResponseSchema = Type.Object({
  status: Type.Literal('ok'),
});

export type HealthResponse = Static<typeof healthResponseSchema>;

export const apiErrorBodySchema = Type.Object({
  error: Type.String(),
  message: Type.String(),
  reason: Type.Optional(Type.String()),
});

export type ApiErrorBody = Static<typeof apiErrorBodySchema>;

export const playerIdSchema = Type.String({
  minLength: 1,
  maxLength: 24,
  pattern: PLAYER_ID_PATTERN,
});

export const playerListResponseSchema = Type.Object({ playerIds: Type.Array(Type.String()) });

export const createPlayerRequestSchema = Type.Object({ playerId: playerIdSchema });

export const createPlayerResponseSchema = Type.Object({ playerId: Type.String() });

export const saveIdSchema = Type.String({
  pattern: '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$',
});

export const deviceIdSchema = Type.String({
  minLength: 8,
  maxLength: 64,
  pattern: '^[A-Za-z0-9-]+$',
});

export const deviceHeadersSchema = Type.Object({
  'x-device-id': deviceIdSchema,
});

export type DeviceHeaders = Static<typeof deviceHeadersSchema>;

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

const readableSlotSaveSchema = Type.Object(
  {
    saveId: saveIdSchema,
    playerId: Type.String(),
    lastPlayedAt: Type.String(),
    summary: gameSummarySchema,
  },
  { additionalProperties: false },
);

const brokenSlotSaveSchema = Type.Object(
  {
    saveId: saveIdSchema,
    playerId: Type.String(),
    lastPlayedAt: Type.String(),
    broken: Type.Literal(true),
  },
  { additionalProperties: false },
);

const slotListingSchema = Type.Object(
  {
    slotNumber: Type.Integer(),
    save: Type.Union([readableSlotSaveSchema, brokenSlotSaveSchema, Type.Null()]),
  },
  { additionalProperties: false },
);

export const slotListResponseSchema = Type.Object({ slots: Type.Array(slotListingSchema) });

export const startGameRequestSchema = Type.Object({
  playerId: playerIdSchema,
  options: Type.Unknown(),
});

export const openedSaveResponseSchema = Type.Object({
  saveId: saveIdSchema,
  slotNumber: Type.Integer(),
  playerId: Type.String(),
  lastPlayedAt: Type.String(),
  moveCount: Type.Integer({ minimum: 0 }),
  state: Type.Unknown(),
});

export type SlotListing = Static<typeof slotListingSchema>;
export type OpenedSave = Static<typeof openedSaveResponseSchema>;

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
