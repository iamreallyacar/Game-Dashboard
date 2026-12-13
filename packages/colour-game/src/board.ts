import type { ColourId } from './colour-set.js';

export type CellIndex = number;

export const BOARD_WIDTH = 10;

export const BOARD_CELL_COUNT = BOARD_WIDTH * BOARD_WIDTH;

export function rowOf(index: CellIndex, width: number): number {
  return Math.floor(index / width);
}

export function columnOf(index: CellIndex, width: number): number {
  return index % width;
}

export function collapseBoard(
  cells: readonly (ColourId | null)[],
  width: number,
): readonly (ColourId | null)[] {
  if (!Number.isInteger(width) || width < 1) {
    throw new RangeError(
      `The board width must be a whole number of 1 or more, got ${String(width)}`,
    );
  }
  if (cells.length % width !== 0) {
    throw new RangeError(
      `The board of ${String(cells.length)} cells is not a whole number of ${String(width)}-cell rows`,
    );
  }
  const rowCount = cells.length / width;

  const fallen: (ColourId | null)[] = Array.from({ length: cells.length }, () => null);
  const columnsWithTiles: number[] = [];
  for (let column = 0; column < width; column += 1) {
    const tiles: ColourId[] = [];
    for (let row = 0; row < rowCount; row += 1) {
      const cell = cells[row * width + column];
      if (cell !== null && cell !== undefined) {
        tiles.push(cell);
      }
    }
    if (tiles.length > 0) {
      columnsWithTiles.push(column);
    }
    const firstRow = rowCount - tiles.length;
    tiles.forEach((colour, tileIndex) => {
      fallen[(firstRow + tileIndex) * width + column] = colour;
    });
  }

  const collapsed: (ColourId | null)[] = Array.from({ length: cells.length }, () => null);
  columnsWithTiles.forEach((sourceColumn, targetColumn) => {
    for (let row = 0; row < rowCount; row += 1) {
      collapsed[row * width + targetColumn] = fallen[row * width + sourceColumn] ?? null;
    }
  });
  return collapsed;
}
