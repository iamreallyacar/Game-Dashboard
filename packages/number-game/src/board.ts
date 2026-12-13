import { DIGITS, type Cell, type Digit } from './cell.js';
import type { CellIndex } from './game-state.js';

export function rowOf(index: CellIndex, width: number): number {
  return Math.floor(index / width);
}

export function columnOf(index: CellIndex, width: number): number {
  return index % width;
}

export function countNumbers(cells: readonly Cell[]): number {
  return cells.filter((cell) => cell !== null).length;
}

export function digitsOnBoard(cells: readonly Cell[]): Digit[] {
  return DIGITS.filter((digit) => cells.includes(digit));
}

export function padToFullRows(cells: readonly Cell[], width: number): Cell[] {
  const missingCells = (width - (cells.length % width)) % width;
  return [...cells, ...Array<Cell>(missingCells).fill(null)];
}

export interface RowRemovalResult {
  readonly cells: Cell[];
  readonly removedRowCount: number;
}

export function clearPair(
  cells: readonly Cell[],
  width: number,
  firstIndex: CellIndex,
  secondIndex: CellIndex,
): RowRemovalResult {
  const clearedCells = cells.map((cell, index) =>
    index === firstIndex || index === secondIndex ? null : cell,
  );
  return removeEmptyRows(clearedCells, width);
}

export function removeEmptyRows(cells: readonly Cell[], width: number): RowRemovalResult {
  const keptCells: Cell[] = [];
  let removedRowCount = 0;
  for (let rowStart = 0; rowStart < cells.length; rowStart += width) {
    const row = cells.slice(rowStart, rowStart + width);
    if (row.every((cell) => cell === null)) {
      removedRowCount++;
    } else {
      keptCells.push(...row);
    }
  }
  return { cells: keptCells, removedRowCount };
}
