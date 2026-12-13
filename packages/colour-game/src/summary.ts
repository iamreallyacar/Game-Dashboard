import { findUnknownField, isWholeNumberAtLeast, readStoredFields } from '@local/stored-values';
import { BOARD_CELL_COUNT } from './board.js';
import type { DifficultyId } from './difficulty.js';
import type { GameState } from './game-state.js';

export type ColourGameSummaryDetails = Readonly<{
  tilesLeft: number;
}>;

export interface ColourGameSummary {
  readonly score: number;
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
