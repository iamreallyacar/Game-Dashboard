import type { CellIndex } from './board.js';
import type { ColourId } from './colour-set.js';

/** One group of same-colour tiles that touch on a side, in reading order. */
export interface TileGroup {
  readonly colour: ColourId;
  readonly indexes: readonly CellIndex[];
}

/** Returns the side-connected same-colour group that contains a cell, or null for an empty cell. */
export function findTileGroup(
  cells: readonly (ColourId | null)[],
  index: CellIndex,
): TileGroup | null {
  throw new Error(
    `findTileGroup is not implemented yet for cell ${String(index)} of ${String(cells.length)} cells`,
  );
}
