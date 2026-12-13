import {
  COLOUR_GAME_ID,
  DIFFICULTY_IDS,
  isDifficultyId,
  parseSummaryDetails,
} from '@local/colour-game';
import type { SummaryDetails } from '@local/game-server-api';
import type { BrowserGame, DetailField } from '../browser-game.js';
import { DIFFICULTY_LABELS } from '../difficulty-labels.js';

export function describeColourGameDetails(
  details: SummaryDetails,
  category?: string,
): readonly DetailField[] {
  if (!isDifficultyId(category)) {
    throw new Error(`Colour Game category must be easy, normal, or hard, got ${String(category)}`);
  }
  const { tilesLeft } = parseSummaryDetails(details);
  return [
    { label: 'Tiles left', value: tilesLeft === 0 ? 'board cleared' : String(tilesLeft) },
    { label: 'Difficulty', value: DIFFICULTY_LABELS[category] },
  ];
}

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
