import type { BlockShape, PlacementRefusal, ShapeColour } from '@local/block-game';
import type { BoardPosition } from '../board-position.js';

export const BLOCK_COLOURS: Readonly<Record<ShapeColour, string>> = {
  0: '#e0705a',
  1: '#e3a33a',
  2: '#59a95f',
  3: '#2f9e9a',
  4: '#4f7fd8',
  5: '#8b6bd6',
  6: '#d0649f',
  7: '#9aae35',
};

export interface ClearEffect {
  readonly id: number;
  readonly clearedCells: readonly BoardPosition[];
  readonly pointsAt: BoardPosition;
  readonly pointsEarned: number;
  readonly cheerWords: string | null;
  readonly curseWords?: string | null;
}

export interface SlotCurseEffect {
  readonly id: number;
  readonly slotIndex: number;
  readonly words: string;
}

export function describeShape(shape: BlockShape): string {
  const blocks = shape.cells.length === 1 ? '1 block' : `${String(shape.cells.length)} blocks`;
  return `${blocks}, ${String(shape.width)} wide, ${String(shape.height)} tall`;
}

export const PLACEMENT_REFUSAL_MESSAGES: Readonly<Record<PlacementRefusal, string>> = {
  'cell-occupied': 'That shape does not fit there',
  'out-of-bounds': 'That shape would stick out of the board',
  'game-over': 'The game is over',
  'slot-out-of-range': 'That slot does not exist',
  'slot-empty': 'That slot is empty',
};
