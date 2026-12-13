import { BLOCK_GAME_CATEGORY, BLOCK_GAME_ID, parseSummaryDetails } from '@local/block-game';
import type { SummaryDetails } from '@local/game-server-api';
import type { BrowserGame, DetailField } from '../browser-game.js';

export function describeBlockGameDetails(details: SummaryDetails): readonly DetailField[] {
  const { linesCleared } = parseSummaryDetails(details);
  return [{ label: 'Lines cleared', value: String(linesCleared) }];
}

export const blockGameBrowserModule: BrowserGame = {
  id: BLOCK_GAME_ID,
  name: 'Block Game',
  description:
    'Drag shapes onto the board. Fill a whole row or column to clear it, and keep going while shapes still fit.',
  categories: [{ id: BLOCK_GAME_CATEGORY, label: 'All games' }],
  describeDetails: describeBlockGameDetails,
  loadNewGameOptionsForm: async () => (await import('./BlockGameOptionsForm.svelte')).default,
  loadPlayScreen: async () => (await import('./BlockGamePlayScreen.svelte')).default,
};
