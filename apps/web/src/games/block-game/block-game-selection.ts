import {
  BOARD_SIZE,
  cellIndexAt,
  getShape,
  shapeFitsAt,
  type BoardGrid,
  type BlockGameMove,
  type ShapeId,
  type ShapeSlots,
} from '@local/block-game';
import type { BoardPosition } from '../board-position.js';
import { buildPlacementPreview, type PlacementPreview } from './placement-preview.js';

export interface SlotSelection {
  readonly slotIndex: number;
  readonly shapeId: ShapeId;
}

export type SlotChoice =
  | { readonly kind: 'selected'; readonly selection: SlotSelection }
  | { readonly kind: 'deselected' }
  | { readonly kind: 'refused'; readonly reason: 'slot-empty' | 'slot-out-of-range' };

export function chooseSlot(
  slots: ShapeSlots,
  current: SlotSelection | null,
  slotIndex: number,
): SlotChoice {
  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= slots.length) {
    return { kind: 'refused', reason: 'slot-out-of-range' };
  }
  const shapeId = slots[slotIndex];
  if (shapeId === null || shapeId === undefined) {
    return { kind: 'refused', reason: 'slot-empty' };
  }
  if (current !== null && current.slotIndex === slotIndex) {
    return { kind: 'deselected' };
  }
  return { kind: 'selected', selection: { slotIndex, shapeId } };
}

export function previewPlacementForCell(
  board: BoardGrid,
  shapeId: ShapeId,
  position: BoardPosition,
): PlacementPreview {
  const shape = getShape(shapeId);
  if (!Number.isInteger(position.row) || !Number.isInteger(position.column)) {
    return { coveredCellIndexes: [], fits: false, clearingCellIndexes: [] };
  }
  const isInside = (line: number): boolean => line >= 0 && line < BOARD_SIZE;
  const onBoard = shape.cells.every(
    (cell) =>
      isInside(position.row + cell.rowOffset) && isInside(position.column + cell.columnOffset),
  );
  if (!onBoard) {
    const coveredCellIndexes = shape.cells.flatMap((cell) => {
      const row = position.row + cell.rowOffset;
      const column = position.column + cell.columnOffset;
      return isInside(row) && isInside(column) ? [cellIndexAt(row, column)] : [];
    });
    return { coveredCellIndexes, fits: false, clearingCellIndexes: [] };
  }
  if (!shapeFitsAt(board, shapeId, position.row, position.column)) {
    const coveredCellIndexes = shape.cells.map((cell) =>
      cellIndexAt(position.row + cell.rowOffset, position.column + cell.columnOffset),
    );
    return { coveredCellIndexes, fits: false, clearingCellIndexes: [] };
  }
  return buildPlacementPreview(board, shapeId, {
    topRow: position.row,
    leftColumn: position.column,
  });
}

export function placementMoveFor(selection: SlotSelection, position: BoardPosition): BlockGameMove {
  return {
    type: 'place-shape',
    slotIndex: selection.slotIndex,
    topRow: position.row,
    leftColumn: position.column,
  };
}

export function describeDestination(position: BoardPosition): string {
  return `Row ${String(position.row + 1)}, column ${String(position.column + 1)}`;
}
