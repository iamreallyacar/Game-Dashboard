import {
  COLOUR_GAME_ID,
  createGame,
  DIFFICULTY_IDS,
  GAME_STATE_UPGRADES,
  parseGameState,
  parseSummaryDetails,
  summarizeGame,
  SUMMARY_DETAILS_UPGRADES,
} from '@local/colour-game';
import { Type } from 'typebox';
import { defineServerGame } from './game-registry.js';

const newGameOptionsSchema = Type.Object(
  {
    difficulty: Type.Union(DIFFICULTY_IDS.map((difficulty) => Type.Literal(difficulty))),
  },
  { additionalProperties: false },
);

// The Colour Game has no move in M9, so this schema accepts no value and every move is refused.
const moveSchema = Type.Never();

export const colourGameServerModule = defineServerGame({
  id: COLOUR_GAME_ID,
  categories: DIFFICULTY_IDS,
  newGameOptionsSchema,
  moveSchema,
  createGame: (options, seed) => createGame({ ...options, seed }),
  stateUpgrades: GAME_STATE_UPGRADES,
  parseState: parseGameState,
  applyMove: () => ({ accepted: false, reason: 'The Colour Game has no move yet' }),
  isGameOver: () => false,
  summarize: summarizeGame,
  summaryDetailsUpgrades: SUMMARY_DETAILS_UPGRADES,
  parseSummaryDetails,
});
