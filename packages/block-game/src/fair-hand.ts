import { BOARD_SIZE, type BoardGrid } from './game-state.js';
import { placeAndClearLines } from './place-and-clear.js';
import type { ShapeId } from './shape-catalogue.js';
import { shapeFitsAnywhere, shapeFitsAt } from './shape-fit.js';

const MAX_FAIR_HAND_SEARCH_PLACEMENTS = 1000;

interface SearchBudget {
  placementsLeft: number;
}

function canPlaceRemainingShapes(
  board: BoardGrid,
  remainingShapeIds: readonly ShapeId[],
  budget: SearchBudget,
): boolean {
  const [firstShapeId] = remainingShapeIds;
  if (firstShapeId === undefined) {
    return true;
  }
  if (remainingShapeIds.length === 1) {
    return shapeFitsAnywhere(board, firstShapeId);
  }
  const triedShapeIds = new Set<ShapeId>();
  for (const [index, shapeId] of remainingShapeIds.entries()) {
    if (triedShapeIds.has(shapeId)) {
      continue;
    }
    triedShapeIds.add(shapeId);
    const shapeIdsAfterThis = remainingShapeIds.filter((_, otherIndex) => otherIndex !== index);
    for (let topRow = 0; topRow < BOARD_SIZE; topRow++) {
      for (let leftColumn = 0; leftColumn < BOARD_SIZE; leftColumn++) {
        if (!shapeFitsAt(board, shapeId, topRow, leftColumn)) {
          continue;
        }
        if (budget.placementsLeft === 0) {
          return false;
        }
        budget.placementsLeft -= 1;
        const placed = placeAndClearLines(board, shapeId, topRow, leftColumn);
        if (canPlaceRemainingShapes({ cells: placed.cells }, shapeIdsAfterThis, budget)) {
          return true;
        }
      }
    }
  }
  return false;
}

export function canPlaceWholeHand(board: BoardGrid, shapeIds: readonly ShapeId[]): boolean {
  return canPlaceRemainingShapes(board, shapeIds, {
    placementsLeft: MAX_FAIR_HAND_SEARCH_PLACEMENTS,
  });
}
