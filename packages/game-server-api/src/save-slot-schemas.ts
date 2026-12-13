import { Type, type Static } from 'typebox';
import { gameSummarySchema } from './game-summary-schemas.js';
import { playerIdSchema } from './player-schemas.js';

export const saveIdSchema = Type.String({
  pattern: '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$',
});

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
