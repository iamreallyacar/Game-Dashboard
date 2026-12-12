import type { ColourId } from './colour-set.js';

/** Position of a cell in reading order, starting at 0 for the top-left cell. */
export type CellIndex = number;

export const BOARD_WIDTH = 10;

export const BOARD_CELL_COUNT = BOARD_WIDTH * BOARD_WIDTH;

export function rowOf(index: CellIndex, width: number): number {
  return Math.floor(index / width);
}

export function columnOf(index: CellIndex, width: number): number {
  return index % width;
}

/**
 * Collapses a board after a pop: every remaining tile falls to the bottom of its column in
 * top-to-bottom order, then fully empty columns close and the columns to their right move left.
 */
export function collapseBoard(
  cells: readonly (ColourId | null)[],
  width: number,
): readonly (ColourId | null)[] {
  throw new Error(
    `collapseBoard is not implemented yet for ${String(cells.length)} cells at width ${String(width)}`,
  );
}
