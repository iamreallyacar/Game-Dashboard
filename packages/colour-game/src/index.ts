// Public entry point of the Colour Game rules. Only what the server and the browser use is
// exported here.
export type { ColourDefinition, ColourId } from './colour-set.js';
export { COLOUR_DEFINITIONS, isColourId } from './colour-set.js';
export type { DifficultyId, DifficultyPreset } from './difficulty.js';
export { DIFFICULTY_IDS, DIFFICULTY_PRESETS, isDifficultyId } from './difficulty.js';
export type { CellIndex } from './board.js';
export { BOARD_CELL_COUNT, BOARD_WIDTH, columnOf, rowOf } from './board.js';
export type { GameState } from './game-state.js';
export type { NewGameOptions } from './new-game.js';
export { createGame } from './new-game.js';
export { InvalidGameStateError, parseGameState } from './parse-game-state.js';
export type { ColourGameSummary, ColourGameSummaryDetails } from './summary.js';
export { InvalidSummaryDetailsError, parseSummaryDetails, summarizeGame } from './summary.js';
export {
  CURRENT_GAME_STATE_VERSION,
  CURRENT_SUMMARY_DETAILS_VERSION,
  GAME_STATE_UPGRADES,
  SUMMARY_DETAILS_UPGRADES,
} from './stored-format-upgrades.js';
export { COLOUR_GAME_ID } from './game-id.js';
