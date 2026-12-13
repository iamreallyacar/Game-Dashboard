import { DIFFICULTY_IDS, NUMBER_GAME_ID, parseSummaryDetails } from '@local/number-game';
import type { SummaryDetails } from '@local/game-server-api';
import type { BrowserGame, DetailField } from '../browser-game.js';
import { DIFFICULTY_LABELS } from '../difficulty-labels.js';

export function describeNumberGameDetails(details: SummaryDetails): readonly DetailField[] {
  const { stage, difficulty } = parseSummaryDetails(details);
  return [
    { label: 'Stage', value: String(stage) },
    { label: 'Difficulty', value: DIFFICULTY_LABELS[difficulty] },
  ];
}

export const numberGameBrowserModule: BrowserGame = {
  id: NUMBER_GAME_ID,
  name: 'Number Game',
  description:
    'Clear pairs of numbers that are equal or add up to 10. Clear the board to reach the next stage.',
  categories: DIFFICULTY_IDS.map((difficulty) => ({
    id: difficulty,
    label: DIFFICULTY_LABELS[difficulty],
  })),
  describeDetails: describeNumberGameDetails,
  loadNewGameOptionsForm: async () => (await import('./NumberGameOptionsForm.svelte')).default,
  loadPlayScreen: async () => (await import('./NumberGamePlayScreen.svelte')).default,
};
