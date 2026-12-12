import { isDifficultyId, parseSummaryDetails } from '@local/colour-game';
import type { SummaryDetails } from '@local/game-server-api';
import type { DetailField } from '../browser-game.js';
import { COLOUR_DIFFICULTY_LABELS } from './colour-difficulty-labels.js';

/** Tiles left and the difficulty, from the summary the rules package writes. */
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
    { label: 'Difficulty', value: COLOUR_DIFFICULTY_LABELS[category] },
  ];
}
