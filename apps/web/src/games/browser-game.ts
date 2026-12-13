import type { Component } from 'svelte';
import type { SummaryDetails } from '@local/game-server-api';
import { blockGameBrowserModule } from './block-game/block-game-module.js';
import { colourGameBrowserModule } from './colour-game/colour-game-module.js';
import { numberGameBrowserModule } from './number-game/number-game-module.js';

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

export interface BrowserGame {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly categories: readonly CategoryOption[];
  describeDetails(details: SummaryDetails, category?: string): readonly DetailField[];
  loadNewGameOptionsForm(): Promise<Component<NewGameOptionsFormProps>>;
  loadPlayScreen(): Promise<Component<PlayScreenProps>>;
}

export class BrowserGameRegistry<Game extends { readonly id: string }> {
  private readonly gamesById = new Map<string, Game>();

  register(game: Game): void {
    if (this.gamesById.has(game.id)) {
      throw new Error(`A game with id '${game.id}' is already registered`);
    }
    this.gamesById.set(game.id, game);
  }

  findGame(gameId: string): Game | null {
    return this.gamesById.get(gameId) ?? null;
  }

  listGames(): readonly Game[] {
    return [...this.gamesById.values()];
  }
}

export function createBrowserGameRegistry(): BrowserGameRegistry<BrowserGame> {
  const registry = new BrowserGameRegistry<BrowserGame>();
  registry.register(numberGameBrowserModule);
  registry.register(blockGameBrowserModule);
  registry.register(colourGameBrowserModule);
  return registry;
}
