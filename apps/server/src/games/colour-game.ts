import {
  COLOUR_GAME_ID,
  DIFFICULTY_IDS,
  GAME_STATE_UPGRADES,
  SUMMARY_DETAILS_UPGRADES,
} from '@local/colour-game';
import { Type, type Static } from 'typebox';
import { expectSameType } from './expect-same-type.js';
import { defineServerGame } from './game-registry.js';

const newGameOptionsSchema = Type.Object(
  { difficulty: Type.String() },
  {
    additionalProperties: false,
  },
);

// The Colour Game has no move in M9, so this schema accepts no value.
const moveSchema = Type.Never();

expectSameType<Static<typeof moveSchema>, never>(true);

function notImplemented(): never {
  throw new Error('The Colour Game server module is not implemented yet');
}

// Phase 6 declares the adapter without joining the registry, so the M9 registry and route tests
// fail on the missing registration instead of a compile error.
export const colourGameServerModule = defineServerGame<
  unknown,
  typeof newGameOptionsSchema,
  typeof moveSchema
>({
  id: COLOUR_GAME_ID,
  categories: DIFFICULTY_IDS,
  newGameOptionsSchema,
  moveSchema,
  createGame: () => notImplemented(),
  stateUpgrades: GAME_STATE_UPGRADES,
  parseState: () => notImplemented(),
  applyMove: () => notImplemented(),
  isGameOver: () => notImplemented(),
  summarize: () => notImplemented(),
  summaryDetailsUpgrades: SUMMARY_DETAILS_UPGRADES,
  parseSummaryDetails: () => notImplemented(),
});
