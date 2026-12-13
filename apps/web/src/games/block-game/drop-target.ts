import { BOARD_SIZE } from '@local/block-game';

export interface ScreenPoint {
  readonly x: number;
  readonly y: number;
}

export interface BoardMetrics {
  readonly left: number;
  readonly top: number;
  readonly innerWidth: number;
  readonly gridLinePx: number;
}

export interface ShapeBox {
  readonly width: number;
  readonly height: number;
}

export interface DropTarget {
  readonly topRow: number;
  readonly leftColumn: number;
}

export const TOUCH_LIFT_PX = 56;
export const TAP_WOBBLE_PX = 8;

export function isPastTapWobble(pointerStart: ScreenPoint, pointer: ScreenPoint): boolean {
  return (
    Math.abs(pointer.x - pointerStart.x) > TAP_WOBBLE_PX ||
    Math.abs(pointer.y - pointerStart.y) > TAP_WOBBLE_PX
  );
}

export function cellPitchOf(metrics: BoardMetrics): number {
  return (metrics.innerWidth + metrics.gridLinePx) / BOARD_SIZE;
}

export function grabOffsetFor(
  shape: ShapeBox,
  cellPitchPx: number,
  pointerType: string,
): ScreenPoint {
  const shapeWidthPx = shape.width * cellPitchPx;
  const shapeHeightPx = shape.height * cellPitchPx;
  if (pointerType === 'touch') {
    return { x: shapeWidthPx / 2, y: shapeHeightPx + TOUCH_LIFT_PX };
  }
  return { x: shapeWidthPx / 2, y: shapeHeightPx / 2 };
}

export function findDropTarget(
  metrics: BoardMetrics,
  shape: ShapeBox,
  shapeTopLeft: ScreenPoint,
): DropTarget | null {
  const cellPitchPx = cellPitchOf(metrics);
  const columnFromLeft = (shapeTopLeft.x - metrics.left) / cellPitchPx;
  const rowFromTop = (shapeTopLeft.y - metrics.top) / cellPitchPx;
  const middleColumn = columnFromLeft + shape.width / 2;
  const middleRow = rowFromTop + shape.height / 2;
  const isOverBoard = (line: number): boolean => line >= 0 && line <= BOARD_SIZE;
  if (!isOverBoard(middleColumn) || !isOverBoard(middleRow)) {
    return null;
  }
  return {
    topRow: clampToBoard(Math.round(rowFromTop), BOARD_SIZE - shape.height),
    leftColumn: clampToBoard(Math.round(columnFromLeft), BOARD_SIZE - shape.width),
  };
}

function clampToBoard(line: number, lastLine: number): number {
  return Math.min(Math.max(line, 0), lastLine);
}
