import type { RandomState } from '@local/seeded-random';
import type { BoardCell } from './board-cell.js';
import type { ShapeId } from './shape-catalogue.js';

export const BOARD_SIZE = 10;

export const SLOT_COUNT = 3;

export type ShapeSlots = readonly [ShapeId | null, ShapeId | null, ShapeId | null];

export type CellIndex = number;

export interface BoardGrid {
  readonly cells: readonly BoardCell[];
}

export interface GameState extends BoardGrid {
  readonly slots: ShapeSlots;
  readonly score: number;
  readonly streak: number;
  readonly linesCleared: number;
  readonly shapesPlaced: number;
  readonly randomState: RandomState;
}
