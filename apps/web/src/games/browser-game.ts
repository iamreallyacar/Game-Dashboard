import type { Component } from 'svelte';
import type { SummaryDetails } from '@local/game-server-api';

export interface CategoryOption {
  readonly id: string;
  readonly label: string;
}

export interface DetailField {
  readonly label: string;
  readonly value: string;
}

export interface NewGameOptionsFormProps {
  readonly onSubmit: (options: unknown) => void;
}

export interface SaveMoveOptions {
  readonly endsGame?: boolean;
}

export interface PlayScreenProps {
  readonly storedState: unknown;
  readonly saveMove: (move: unknown, options?: SaveMoveOptions) => void;
  readonly newGamePath: string;
  readonly dashboardPath: string;
}

interface BrowserGameBase {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly categories: readonly CategoryOption[];
  describeDetails(details: SummaryDetails, category?: string): readonly DetailField[];
}

export interface SavedBrowserGame extends BrowserGameBase {
  loadNewGameOptionsForm(): Promise<Component<NewGameOptionsFormProps>>;
  loadPlayScreen(): Promise<Component<PlayScreenProps>>;
}

export type BrowserGame = SavedBrowserGame;
