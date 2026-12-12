import { findUnknownField, isWholeNumberAtLeast, readStoredFields } from '@local/stored-values';
import { BOARD_CELL_COUNT } from './board.js';
import type { DifficultyId } from './difficulty.js';
import type { GameState } from './game-state.js';

// A type instead of an interface, because only a type can be passed where the server expects a
// plain record of strings and numbers.
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type ColourGameSummaryDetails = {
  readonly tilesLeft: number;
};

export interface ColourGameSummary {
  readonly score: number;
  /** High scores are filtered by difficulty. */
  readonly category: DifficultyId;
  readonly details: ColourGameSummaryDetails;
}

export class InvalidSummaryDetailsError extends Error {
  override readonly name = 'InvalidSummaryDetailsError';
}

export function summarizeGame(state: GameState): ColourGameSummary {
  return {
    score: state.score,
    category: state.difficulty,
    details: { tilesLeft: state.tilesLeft },
  };
}

function fail(message: string): never {
  throw new InvalidSummaryDetailsError(`Invalid Colour Game summary details: ${message}`);
}

/** Checks summary details read back from storage or from the server, and returns them typed. */
export function parseSummaryDetails(value: unknown): ColourGameSummaryDetails {
  const record = readStoredFields(value) ?? fail('expected an object');
  const unknownField = findUnknownField(record, ['tilesLeft']);
  if (unknownField !== null) {
    fail(`unknown field '${unknownField}'`);
  }
  const tilesLeft = record.get('tilesLeft');
  if (!isWholeNumberAtLeast(tilesLeft, 0) || tilesLeft > BOARD_CELL_COUNT) {
    fail(`tilesLeft must be a whole number from 0 to ${String(BOARD_CELL_COUNT)}`);
  }
  return { tilesLeft };
}
