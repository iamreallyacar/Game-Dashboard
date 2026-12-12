import type { GameState } from './game-state.js';

// A type instead of an interface, because only a type can be passed where the server expects a
// plain record of strings and numbers.
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type ColourGameSummaryDetails = {
  readonly tilesLeft: number;
};

export interface ColourGameSummary {
  readonly score: number;
  readonly category: string;
  readonly details: ColourGameSummaryDetails;
}

export class InvalidSummaryDetailsError extends Error {
  override readonly name = 'InvalidSummaryDetailsError';
}

export function summarizeGame(state: GameState): ColourGameSummary {
  throw new Error(
    `Colour Game summary is not implemented yet for score ${String(state.score)} and difficulty ${state.difficulty}`,
  );
}

export function parseSummaryDetails(value: unknown): ColourGameSummaryDetails {
  throw new Error(
    `Colour Game summary details parsing is not implemented yet for ${JSON.stringify(value)}`,
  );
}
