import { COLOUR_GAME_ID, DIFFICULTY_IDS } from '@local/colour-game';
import type { BrowserGame } from '../browser-game.js';
import { DIFFICULTY_LABELS } from '../difficulty-labels.js';
import { describeColourGameDetails } from './describe-colour-game-details.js';

export const colourGameBrowserModule: BrowserGame = {
  id: COLOUR_GAME_ID,
  name: 'Colour Game',
  description:
    'Pop groups of two or more matching colours so the remaining tiles fall. Clear the board for a bonus.',
  categories: DIFFICULTY_IDS.map((difficulty) => ({
    id: difficulty,
    label: DIFFICULTY_LABELS[difficulty],
  })),
  describeDetails: describeColourGameDetails,
  loadNewGameOptionsForm: async () => (await import('./ColourGameOptionsForm.svelte')).default,
  loadPlayScreen: async () => (await import('./ColourGamePlayScreen.svelte')).default,
};
