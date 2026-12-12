import type { Component } from 'svelte';
import type { SummaryDetails } from '@local/game-server-api';

/** A value high scores can be filtered by, such as a difficulty. */
export interface CategoryOption {
  readonly id: string;
  readonly label: string;
}

/** One labelled value shown next to a save slot or a high score, such as "Stage: 3". */
export interface DetailField {
  readonly label: string;
  readonly value: string;
}

export interface NewGameOptionsFormProps {
  /** Called with the options the server expects for a new game of this game. */
  readonly onSubmit: (options: unknown) => void;
}

/** Extra facts about a move the save queue needs, so a game-ending move is handled correctly. */
export interface SaveMoveOptions {
  /** True when the queued move ends the game and the server frees the save slot with it. */
  readonly endsGame?: boolean;
}

export interface PlayScreenProps {
  /** The state from the server. The game checks its shape before using it. */
  readonly storedState: unknown;
  /** Applies nothing itself. It only sends a move the game has already applied to the server. */
  readonly saveMove: (move: unknown, options?: SaveMoveOptions) => void;
  /** The game page, where an empty save slot starts a new game. */
  readonly newGamePath: string;
  readonly dashboardPath: string;
}

/** What every game gives the browser app. The game id must match the server module. */
interface BrowserGameBase {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly categories: readonly CategoryOption[];
  /**
   * Turns the details and category of a save slot or high score into labelled values. The
   * two-argument form is the approved M9 signature. The one-argument overload keeps every
   * earlier formatter test, and every earlier game formatter that never needed the category,
   * unchanged.
   */
  // Keep the one-argument overload, rather than one optional parameter, so the approved
  // two-argument signature stays required for new callers.
  // eslint-disable-next-line @typescript-eslint/unified-signatures
  describeDetails(details: SummaryDetails, category: string): readonly DetailField[];
  describeDetails(details: SummaryDetails): readonly DetailField[];
}

/** A game played by one player in a save slot, one move at a time. */
export interface SavedBrowserGame extends BrowserGameBase {
  /** Downloads the form only when it is first needed, so the dashboard loads fast. */
  loadNewGameOptionsForm(): Promise<Component<NewGameOptionsFormProps>>;
  /** Downloads the play screen only when it is first needed, so the dashboard loads fast. */
  loadPlayScreen(): Promise<Component<PlayScreenProps>>;
}

/** The only kind of game the dashboard offers now. */
export type BrowserGame = SavedBrowserGame;
