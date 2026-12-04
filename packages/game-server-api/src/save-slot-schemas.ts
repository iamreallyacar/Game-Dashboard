import { Type, type Static } from 'typebox';
import { gameSummarySchema } from './game-summary-schemas.js';
import { playerIdSchema } from './player-schemas.js';

/**
 * The id the server gives each new save. A slot can hold many games one after another, so links
 * and requests name the save as well as the slot, and a stale one cannot reach a newer game.
 */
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
  // Each game checks its own new game options.
  options: Type.Unknown(),
});

/** The answer to starting a game in a slot or opening a slot. */
export const openedSaveResponseSchema = Type.Object({
  saveId: saveIdSchema,
  slotNumber: Type.Integer(),
  playerId: Type.String(),
  lastPlayedAt: Type.String(),
  /** How many moves were applied to this save. The next move is sent with this as its number. */
  moveCount: Type.Integer({ minimum: 0 }),
  // Each game checks its own state shape before using it.
  state: Type.Unknown(),
});

export type SlotListing = Static<typeof slotListingSchema>;
export type OpenedSave = Static<typeof openedSaveResponseSchema>;
