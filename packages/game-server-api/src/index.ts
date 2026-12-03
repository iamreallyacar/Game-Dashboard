// The request and answer shapes of the server API, shared by the server and the browser app so
// the two cannot drift apart. The routes are listed in API.md.
export { checkContractValue, type ContractCheckResult } from './contract-check.js';
export { apiErrorBodySchema, type ApiErrorBody } from './error-body.js';
export { healthResponseSchema, type HealthResponse } from './health-schemas.js';
export {
  gameSummarySchema,
  type GameSummary,
  type SummaryDetails,
} from './game-summary-schemas.js';
export {
  gameResultSchema,
  highScoresQuerySchema,
  highScoresResponseSchema,
  personalBestsParamsSchema,
  personalBestsResponseSchema,
  type GameResult,
} from './high-score-schemas.js';
export { moveRequestSchema, moveResponseSchema, type MoveResponse } from './move-schemas.js';
export {
  createPlayerRequestSchema,
  createPlayerResponseSchema,
  playerIdSchema,
  playerListResponseSchema,
} from './player-schemas.js';
export {
  deviceHeadersSchema,
  deviceIdSchema,
  saveIdSchema,
  type DeviceHeaders,
} from './request-identifiers.js';
export {
  openedSaveResponseSchema,
  slotListResponseSchema,
  startGameRequestSchema,
  type OpenedSave,
  type SlotListing,
} from './save-slot-schemas.js';
