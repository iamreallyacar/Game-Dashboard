import { isRandomState } from '@local/seeded-random';
import {
  findUnknownField,
  isWholeNumberAtLeast,
  readStoredFields,
  type StoredFormatUpgrade,
} from '@local/stored-values';
import { BOARD_CELL_COUNT } from './board.js';
import {
  isColourId,
  isDifficultyId,
  type ColourId,
  type DifficultyId,
  type GameState,
} from './types.js';

export const GAME_STATE_UPGRADES: readonly StoredFormatUpgrade[] = [];

export const SUMMARY_DETAILS_UPGRADES: readonly StoredFormatUpgrade[] = [];

export const CURRENT_GAME_STATE_VERSION = 1;

export const CURRENT_SUMMARY_DETAILS_VERSION = 1;

export class InvalidGameStateError extends Error {
  override readonly name = 'InvalidGameStateError';
}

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

const GAME_STATE_KEYS: readonly (keyof GameState)[] = [
  'cells',
  'score',
  'tilesLeft',
  'difficulty',
  'randomState',
];

function failGameState(message: string): never {
  throw new InvalidGameStateError(`Invalid game state: ${message}`);
}

function readCells(value: unknown): (ColourId | null)[] {
  if (!Array.isArray(value)) {
    failGameState('cells must be an array');
  }
  if (value.length !== BOARD_CELL_COUNT) {
    failGameState(
      `cells must hold exactly ${String(BOARD_CELL_COUNT)} tiles, got ${String(value.length)}`,
    );
  }
  return value.map((cell: unknown, index): ColourId | null => {
    if (cell !== null && !isColourId(cell)) {
      failGameState(`cell ${String(index)} must be a known colour or empty`);
    }
    return cell;
  });
}

export function parseGameState(value: unknown): GameState {
  const record = readStoredFields(value) ?? failGameState('expected an object');
  const unknownField = findUnknownField(record, GAME_STATE_KEYS);
  if (unknownField !== null) {
    failGameState(`unknown field '${unknownField}'`);
  }

  const cells = readCells(record.get('cells'));
  const filledCellCount = cells.filter((cell) => cell !== null).length;
  const score = record.get('score');
  if (!isWholeNumberAtLeast(score, 0)) {
    failGameState('score must be a whole number of 0 or more');
  }
  const tilesLeft = record.get('tilesLeft');
  if (!isWholeNumberAtLeast(tilesLeft, 0) || tilesLeft > BOARD_CELL_COUNT) {
    failGameState(`tilesLeft must be a whole number from 0 to ${String(BOARD_CELL_COUNT)}`);
  }
  if (tilesLeft !== filledCellCount) {
    failGameState(`tilesLeft must equal the ${String(filledCellCount)} filled tiles`);
  }
  const difficulty = record.get('difficulty');
  if (!isDifficultyId(difficulty)) {
    failGameState('difficulty must be one of easy, normal, hard');
  }
  const randomState = record.get('randomState');
  if (!isRandomState(randomState)) {
    failGameState('randomState must be a whole number from 0 to 4294967295');
  }

  return { cells, score, tilesLeft, difficulty, randomState };
}

export function summarizeGame(state: GameState): ColourGameSummary {
  return {
    score: state.score,
    category: state.difficulty,
    details: { tilesLeft: state.tilesLeft },
  };
}

function failSummaryDetails(message: string): never {
  throw new InvalidSummaryDetailsError(`Invalid Colour Game summary details: ${message}`);
}

export function parseSummaryDetails(value: unknown): ColourGameSummaryDetails {
  const record = readStoredFields(value) ?? failSummaryDetails('expected an object');
  const unknownField = findUnknownField(record, ['tilesLeft']);
  if (unknownField !== null) {
    failSummaryDetails(`unknown field '${unknownField}'`);
  }
  const tilesLeft = record.get('tilesLeft');
  if (!isWholeNumberAtLeast(tilesLeft, 0) || tilesLeft > BOARD_CELL_COUNT) {
    failSummaryDetails(`tilesLeft must be a whole number from 0 to ${String(BOARD_CELL_COUNT)}`);
  }
  return { tilesLeft };
}
