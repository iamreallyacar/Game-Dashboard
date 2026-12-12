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
