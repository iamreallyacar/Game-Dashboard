/** Position of a cell in reading order, starting at 0 for the top-left cell. */
export type CellIndex = number;

// Phase 6 declares the board size but leaves it unset so the M9 board tests fail on missing
// behavior. Phase 7 sets the fixed 10 by 10 size from the approved module design.
export const BOARD_WIDTH = 0;

export const BOARD_CELL_COUNT = 0;

export function rowOf(index: CellIndex, width: number): number {
  throw new Error(
    `rowOf is not implemented yet for index ${String(index)} and width ${String(width)}`,
  );
}

export function columnOf(index: CellIndex, width: number): number {
  throw new Error(
    `columnOf is not implemented yet for index ${String(index)} and width ${String(width)}`,
  );
}
