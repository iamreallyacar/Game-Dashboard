import type { SummaryDetails } from '@local/game-server-api';
import type { DetailField } from '../browser-game.js';

// Phase 6 returns no fields so the M9 detail tests fail on missing behavior, and a mounted slot
// list never throws when an earlier caller omits the category.
export function describeColourGameDetails(
  details: SummaryDetails,
  category?: string,
): readonly DetailField[] {
  const tilesLeft = details['tilesLeft'];
  if (tilesLeft === undefined || category === undefined || category.length < 0) {
    return [];
  }
  return [];
}
