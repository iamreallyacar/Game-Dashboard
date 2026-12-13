import { findUnknownField, isWholeNumberAtLeast, readStoredFields } from '@local/stored-values';
import type { GameState } from './game-state.js';

export const BLOCK_GAME_CATEGORY = 'standard';

export const BLOCK_GAME_CATEGORIES: readonly string[] = [BLOCK_GAME_CATEGORY];

export type BlockGameSummaryDetails = Readonly<{
  linesCleared: number;
}>;

export interface BlockGameSummary {
  readonly score: number;
  readonly category: string;
  readonly details: BlockGameSummaryDetails;
}

export class InvalidSummaryDetailsError extends Error {
  override readonly name = 'InvalidSummaryDetailsError';
}

export function summarizeGame(state: GameState): BlockGameSummary {
  return {
    score: state.score,
    category: BLOCK_GAME_CATEGORY,
    details: { linesCleared: state.linesCleared },
  };
}

function fail(message: string): never {
  throw new InvalidSummaryDetailsError(`Invalid Block Game summary details: ${message}`);
}

export function parseSummaryDetails(value: unknown): BlockGameSummaryDetails {
  const record = readStoredFields(value) ?? fail('expected an object');
  const unknownField = findUnknownField(record, ['linesCleared']);
  if (unknownField !== null) {
    fail(`unknown field '${unknownField}'`);
  }
  const linesCleared = record.get('linesCleared');
  if (!isWholeNumberAtLeast(linesCleared, 0)) {
    fail('linesCleared must be a whole number of 0 or more');
  }
  return { linesCleared };
}
