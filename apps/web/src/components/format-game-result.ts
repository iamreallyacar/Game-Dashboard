import type { GameResult } from '@local/game-server-api';
import type { BrowserGame } from '../games/browser-game.js';

export function describeResultDetails(game: BrowserGame, result: GameResult): string {
  return game
    .describeDetails(result.details, result.category)
    .map((field) => `${field.label} ${field.value}`)
    .join(', ');
}

export function formatResultDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString();
}
