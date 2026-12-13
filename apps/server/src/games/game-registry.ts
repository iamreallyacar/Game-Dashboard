import { checkContractValue, type GameSummary, type SummaryDetails } from '@local/game-server-api';
import type { StoredFormatUpgrade } from '@local/stored-values';
import type { Static, TSchema } from 'typebox';
import { HttpError } from '../http-error.js';
import {
  BROKEN_SAVE,
  currentFormatVersion,
  readStoredJson,
  readStoredSummaryDetails,
  type StoredSummaryDetails,
} from './stored-format.js';

export type GameMoveOutcome<State> =
  | { readonly accepted: true; readonly state: State }
  | { readonly accepted: false; readonly reason: string };

export interface ServerGameDefinition<
  State,
  NewGameOptionsSchema extends TSchema,
  MoveSchema extends TSchema,
> {
  readonly id: string;
  readonly categories: readonly string[];
  readonly newGameOptionsSchema: NewGameOptionsSchema;
  readonly moveSchema: MoveSchema;
  createGame(options: Static<NewGameOptionsSchema>, seed: number): State;
  readonly stateUpgrades: readonly StoredFormatUpgrade[];
  parseState(stored: unknown): State;
  applyMove(state: State, move: Static<MoveSchema>): GameMoveOutcome<State>;
  isGameOver(state: State): boolean;
  summarize(state: State): GameSummary;
  readonly summaryDetailsUpgrades: readonly StoredFormatUpgrade[];
  parseSummaryDetails(stored: unknown): SummaryDetails;
}

export interface StoredGameState {
  readonly stateJson: string;
  readonly stateVersion: number;
}

export interface StartedGame {
  readonly state: unknown;
  readonly storedState: StoredGameState;
}

export type RegisteredMoveOutcome =
  | {
      readonly accepted: true;
      readonly storedState: StoredGameState;
      readonly gameOver: boolean;
      readonly summary: GameSummary;
      readonly storedSummaryDetails: StoredSummaryDetails;
    }
  | { readonly accepted: false; readonly reason: string };

export interface RegisteredGame {
  readonly id: string;
  readonly categories: readonly string[];
  startGame(options: unknown, seed: number): StartedGame;
  readState(stored: StoredGameState): unknown;
  applyMove(stored: StoredGameState, move: unknown): RegisteredMoveOutcome;
  summarize(stored: StoredGameState): GameSummary;
  readSummaryDetails(stored: StoredSummaryDetails): SummaryDetails;
}

export function defineServerGame<
  State,
  NewGameOptionsSchema extends TSchema,
  MoveSchema extends TSchema,
>(definition: ServerGameDefinition<State, NewGameOptionsSchema, MoveSchema>): RegisteredGame {
  const stateVersion = currentFormatVersion(definition.stateUpgrades);
  const detailsVersion = currentFormatVersion(definition.summaryDetailsUpgrades);

  function parseStoredState(stored: StoredGameState): State {
    return readStoredJson(
      stored.stateJson,
      stored.stateVersion,
      definition.stateUpgrades,
      (value) => definition.parseState(value),
      BROKEN_SAVE,
    );
  }

  function storeState(state: State): StoredGameState {
    return { stateJson: JSON.stringify(state), stateVersion };
  }

  return {
    id: definition.id,
    categories: definition.categories,

    startGame(options, seed) {
      const checked = checkContractValue(definition.newGameOptionsSchema, options);
      if (!checked.ok) {
        throw new HttpError(
          400,
          'invalid-options',
          `New game options are invalid: ${checked.problem}`,
        );
      }
      const state = definition.createGame(checked.value, seed);
      return { state, storedState: storeState(state) };
    },

    readState: parseStoredState,

    applyMove(stored, move) {
      const checked = checkContractValue(definition.moveSchema, move);
      if (!checked.ok) {
        throw new HttpError(400, 'invalid-move', `Move is invalid: ${checked.problem}`);
      }
      const outcome = definition.applyMove(parseStoredState(stored), checked.value);
      if (!outcome.accepted) {
        return { accepted: false, reason: outcome.reason };
      }
      const summary = definition.summarize(outcome.state);
      return {
        accepted: true,
        storedState: storeState(outcome.state),
        gameOver: definition.isGameOver(outcome.state),
        summary,
        storedSummaryDetails: { detailsJson: JSON.stringify(summary.details), detailsVersion },
      };
    },

    summarize(stored) {
      return definition.summarize(parseStoredState(stored));
    },

    readSummaryDetails(stored) {
      return readStoredSummaryDetails(stored, definition.summaryDetailsUpgrades, (value) =>
        definition.parseSummaryDetails(value),
      );
    },
  };
}

type SameType<First, Second> = [First] extends [Second]
  ? [Second] extends [First]
    ? true
    : false
  : false;

export function expectSameType<First, Second>(sameType: SameType<First, Second>): boolean {
  return sameType;
}

export class GameRegistry {
  private readonly gamesById = new Map<string, RegisteredGame>();

  register(game: RegisteredGame): void {
    if (this.gamesById.has(game.id)) {
      throw new Error(`A game with id '${game.id}' is already registered`);
    }
    this.gamesById.set(game.id, game);
  }

  getSavedGame(gameId: string): RegisteredGame {
    const game = this.gamesById.get(gameId);
    if (game === undefined) {
      throw new HttpError(404, 'unknown-game', `There is no game with id '${gameId}'`);
    }
    return game;
  }
}
