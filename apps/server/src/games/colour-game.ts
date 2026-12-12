import {
  applyMove,
  COLOUR_GAME_ID,
  createGame,
  DIFFICULTY_IDS,
  GAME_STATE_UPGRADES,
  isGameOver,
  parseGameState,
  parseSummaryDetails,
  summarizeGame,
  SUMMARY_DETAILS_UPGRADES,
  type ColourGameMove,
} from '@local/colour-game';
import { Type, type Static } from 'typebox';
import { expectSameType } from './expect-same-type.js';
import { defineServerGame } from './game-registry.js';

const newGameOptionsSchema = Type.Object(
  {
    difficulty: Type.Union(DIFFICULTY_IDS.map((difficulty) => Type.Literal(difficulty))),
  },
  { additionalProperties: false },
);

const moveSchema = Type.Object(
  {
    type: Type.Literal('pop'),
    index: Type.Integer(),
  },
  { additionalProperties: false },
);

// The schema checks moves at run time and the rules package owns the move type.
expectSameType<Static<typeof moveSchema>, ColourGameMove>(true);

export const colourGameServerModule = defineServerGame({
  id: COLOUR_GAME_ID,
  categories: DIFFICULTY_IDS,
  newGameOptionsSchema,
  moveSchema,
  createGame: (options, seed) => createGame({ ...options, seed }),
  stateUpgrades: GAME_STATE_UPGRADES,
  parseState: parseGameState,
  applyMove,
  isGameOver,
  summarize: summarizeGame,
  summaryDetailsUpgrades: SUMMARY_DETAILS_UPGRADES,
  parseSummaryDetails,
});
