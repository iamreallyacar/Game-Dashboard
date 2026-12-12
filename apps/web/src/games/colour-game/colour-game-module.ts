import { COLOUR_GAME_ID, DIFFICULTY_IDS } from '@local/colour-game';
import type { SavedBrowserGame } from '../browser-game.js';
import { COLOUR_DIFFICULTY_LABELS } from './colour-difficulty-labels.js';
import { describeColourGameDetails } from './describe-colour-game-details.js';

// Phase 6 keeps the description and categories incomplete so the M9 module and registry tests
// fail on missing behavior. The loaders point at the placeholder screens.
export const colourGameBrowserModule: SavedBrowserGame = {
  id: COLOUR_GAME_ID,
  name: 'Colour Game',
  description:
    'Pop groups of two or more matching colours so the remaining tiles fall. Clear the board for a bonus.',
  categories: DIFFICULTY_IDS.map((difficulty) => ({
    id: difficulty,
    label: COLOUR_DIFFICULTY_LABELS[difficulty],
  })),
  describeDetails: describeColourGameDetails,
  loadNewGameOptionsForm: async () => (await import('./ColourGameOptionsForm.svelte')).default,
  loadPlayScreen: async () => (await import('./ColourGamePlayScreen.svelte')).default,
};
